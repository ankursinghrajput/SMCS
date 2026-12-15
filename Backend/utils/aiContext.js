const User = require("../models/user");
const Class = require("../models/class");
const Subject = require("../models/subject");
const Attendance = require("../models/attendance");
const Marks = require("../models/marks");
const Notice = require("../models/noticeBoard");
const Holiday = require("../models/holiday");
const ContactInfo = require("../models/contactInfo");

const formatDate = (d) => (d ? new Date(d).toISOString().split("T")[0] : null);

/**
 * Fetches ONLY the MongoDB data the logged-in user is permitted to access.
 * Passwords and unrelated users' private records are never included.
 */
async function buildPermittedAiContext(user) {
  const now = new Date();
  const role = user.role;

  // 1. Common data scoped by notice audience
  const audienceFilter =
    role === "admin" ? {} : { audience: { $in: ["all", role] } };

  const [notices, holidays, contactInfo] = await Promise.all([
    Notice.find({
      ...audienceFilter,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    })
      .sort({ date: -1 })
      .limit(15)
      .lean(),
    Holiday.find().sort({ startDate: 1 }).limit(20).lean(),
    ContactInfo.find().limit(5).lean(),
  ]);

  const baseContext = {
    currentUser: {
      name: user.name,
      email: user.email,
      role: user.role,
    },
    schoolContact: contactInfo.map((c) => ({
      email: c.email,
      contactNumber: c.contactNumber,
    })),
    notices: notices.map((n) => ({
      title: n.title,
      description: n.description,
      audience: n.audience,
      date: formatDate(n.date),
    })),
    holidays: holidays.map((h) => ({
      title: h.title,
      type: h.type,
      startDate: formatDate(h.startDate),
      endDate: formatDate(h.endDate),
      description: h.description,
    })),
  };

  // 2. Student: ONLY their own class, subjects, attendance, and marks
  if (role === "student") {
    const [studentClass, subjects, attendanceRecords, marksDocs] =
      await Promise.all([
        user.classId ? Class.findById(user.classId).lean() : null,
        user.classId
          ? Subject.find({ classId: user.classId })
              .populate("teacher", "name email")
              .lean()
          : [],
        Attendance.find({ student: user._id })
          .populate("subject", "name")
          .sort({ date: -1 })
          .limit(60)
          .lean(),
        Marks.find({ student: user._id }).populate("subject", "name"),
      ]);

    // Compute per-subject and overall attendance summary
    const subjectStats = {};
    let totalClasses = 0;
    let totalPresent = 0;

    for (const rec of attendanceRecords) {
      const subjName = rec.subject?.name || "Unknown";
      if (!subjectStats[subjName]) {
        subjectStats[subjName] = { total: 0, present: 0, absent: 0, late: 0, excused: 0 };
      }
      subjectStats[subjName].total += 1;
      subjectStats[subjName][rec.status] =
        (subjectStats[subjName][rec.status] || 0) + 1;

      totalClasses += 1;
      if (rec.status === "present" || rec.status === "late") {
        totalPresent += 1;
      }
    }

    return {
      ...baseContext,
      myClass: studentClass
        ? { name: studentClass.name, section: studentClass.section || "" }
        : null,
      mySubjects: subjects.map((s) => ({
        name: s.name,
        teacher: s.teacher?.name || "Unassigned",
      })),
      myAttendance: {
        overallPercentage:
          totalClasses > 0
            ? Number(((totalPresent / totalClasses) * 100).toFixed(2))
            : null,
        totalRecords: totalClasses,
        bySubject: subjectStats,
        recentRecords: attendanceRecords.slice(0, 15).map((r) => ({
          subject: r.subject?.name || "Unknown",
          date: formatDate(r.date),
          status: r.status,
        })),
      },
      myMarks: marksDocs.map((m) => ({
        subject: m.subject?.name || "Unknown",
        examType: m.examType,
        marks: m.marks,
        totalMarks: m.totalMarks,
        passingMarks: m.passingMarks,
        percentage: m.percentage,
        grade: m.grade,
        status: m.status,
      })),
    };
  }

  // 3. Faculty: ONLY subjects they teach and students in those classes
  if (role === "faculty") {
    const mySubjects = await Subject.find({ teacher: user._id })
      .populate("classId", "name section")
      .lean();

    const classIds = [
      ...new Set(
        mySubjects.map((s) => s.classId?._id?.toString()).filter(Boolean)
      ),
    ];
    const subjectIds = mySubjects.map((s) => s._id);

    const [studentsInMyClasses, recentMarks] = await Promise.all([
      classIds.length > 0
        ? User.find({ role: "student", classId: { $in: classIds } })
            .select("name email classId")
            .populate("classId", "name section")
            .limit(60)
            .lean()
        : [],
      subjectIds.length > 0
        ? Marks.find({ subject: { $in: subjectIds } })
            .populate("student", "name")
            .populate("subject", "name")
            .sort({ updatedAt: -1 })
            .limit(40)
        : [],
    ]);

    return {
      ...baseContext,
      assignedSubjects: mySubjects.map((s) => ({
        subject: s.name,
        class: s.classId
          ? `${s.classId.name}${s.classId.section ? ` (${s.classId.section})` : ""}`
          : "Unknown",
      })),
      studentsInMyClasses: studentsInMyClasses.map((st) => ({
        name: st.name,
        email: st.email,
        class: st.classId
          ? `${st.classId.name}${st.classId.section ? ` (${st.classId.section})` : ""}`
          : "Unassigned",
      })),
      recentMarksForMySubjects: recentMarks.map((m) => ({
        student: m.student?.name || "Unknown",
        subject: m.subject?.name || "Unknown",
        examType: m.examType,
        marks: m.marks,
        totalMarks: m.totalMarks,
        grade: m.grade,
        status: m.status,
      })),
    };
  }

  // 4. Admin: School-wide summary, classes, subjects, and directories (no passwords)
  const [studentCount, facultyList, classes, subjects, studentsSample] =
    await Promise.all([
      User.countDocuments({ role: "student" }),
      User.find({ role: "faculty" }).select("name email contactNumber").lean(),
      Class.find().lean(),
      Subject.find()
        .populate("classId", "name section")
        .populate("teacher", "name")
        .lean(),
      User.find({ role: "student" })
        .select("name email classId")
        .populate("classId", "name section")
        .limit(50)
        .lean(),
    ]);

  return {
    ...baseContext,
    schoolSummary: {
      totalStudents: studentCount,
      totalFaculty: facultyList.length,
      totalClasses: classes.length,
      totalSubjects: subjects.length,
    },
    classes: classes.map((c) => ({
      name: c.name,
      section: c.section || "",
    })),
    subjects: subjects.map((s) => ({
      name: s.name,
      class: s.classId
        ? `${s.classId.name}${s.classId.section ? ` (${s.classId.section})` : ""}`
        : "Unknown",
      teacher: s.teacher?.name || "Unassigned",
    })),
    facultyDirectory: facultyList.map((f) => ({
      name: f.name,
      email: f.email,
      contactNumber: f.contactNumber,
    })),
    studentsSample: studentsSample.map((st) => ({
      name: st.name,
      email: st.email,
      class: st.classId
        ? `${st.classId.name}${st.classId.section ? ` (${st.classId.section})` : ""}`
        : "Unassigned",
    })),
  };
}

module.exports = { buildPermittedAiContext };
