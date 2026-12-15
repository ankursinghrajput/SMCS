import json
import os
from typing import Any, Dict, List, Optional
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pydantic import Field
from langchain_google_genai import ChatGoogleGenerativeAI

load_dotenv()

google_api_key = os.getenv("GOOGLE_API_KEY")

app = FastAPI(title="SMCS AI Assistant Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str


class ChatRequest(BaseModel):
    message: str
    history: List[ChatMessage] = Field(default_factory=list)
    user_role: Optional[str] = None
    user_name: Optional[str] = None
    context: Optional[Dict[str, Any]] = None


def get_chat_model() -> ChatGoogleGenerativeAI:
    if not google_api_key:
        raise HTTPException(
            status_code=500,
            detail="GOOGLE_API_KEY is not configured in AiServices/.env",
        )
    return ChatGoogleGenerativeAI(
        model="gemini-3.5-flash-lite",
        temperature=0.7,
        max_output_tokens=500,
        google_api_key=google_api_key,
    )


@app.get("/")
def home():
    return {"message": "AI Service Running"}


@app.post("/chat")
def chat_endpoint(payload: ChatRequest):
    user_message = payload.message.strip()
    if not user_message:
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    role_context = f" The user's role in the school portal is {payload.user_role}." if payload.user_role else ""
    name_context = f" Their name is {payload.user_name}." if payload.user_name else ""
    data_context = (
        "\n\nPermitted School Data for this user (JSON):\n"
        f"{json.dumps(payload.context, ensure_ascii=False)}"
        if payload.context
        else ""
    )

    messages = [
        (
            "system",
            "You are the SMCS School Portal AI Assistant. "
            "Be helpful, concise, and explain things in simple words. "
            "Use ONLY the permitted school data provided below to answer questions about marks, attendance, "
            "classes, subjects, notices, holidays, or school users. "
            "Never make up records or reveal data not present in the permitted context; if the user asks for "
            "information outside their permitted data, politely let them know you don't have access to it."
            f"{role_context}{name_context}{data_context}",
        )
    ]

    for item in payload.history[-10:]:
        role = "human" if item.role == "user" else "assistant"
        messages.append((role, item.content))

    messages.append(("human", user_message))

    try:
        chat = get_chat_model()
        response = chat.invoke(messages)
        return {"reply": response.text}
    except HTTPException:
        raise
    except Exception as exc:
        print("AI Error:", exc)
        raise HTTPException(
            status_code=502,
            detail="Unable to generate AI response"
        )
