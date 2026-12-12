
#For the terminal purpose only. This is not used in the project. 


import os
from dotenv import load_dotenv
from langchain_google_genai import ChatGoogleGenerativeAI

# Load environment variables from .env
load_dotenv()

# Get Google API key
google_api_key = os.getenv("GOOGLE_API_KEY")

if not google_api_key:
    raise ValueError("Google API key not found in .env")

# Connect to Gemini model
chat = ChatGoogleGenerativeAI(
    model="gemini-3.5-flash-lite",
    temperature=0.7,
    max_output_tokens=300,
    google_api_key=google_api_key
)

# Conversation history
messages = [
    (
        "system",
        "You are a helpful AI assistant. "
        "Explain things in simple words."
    )
]

print("\n===== LangChain + Gemini Chat =====")
print("Type 'exit' to stop.\n")

while True:

    user_input = input("You: ").strip()

    if user_input.lower() in ["exit", "quit"]:
        print("AI: Goodbye!")
        break

    if not user_input:
        continue

    messages.append(("human", user_input))

    try:
        response = chat.invoke(messages)

        print("\nAI:", response.content, "\n")

        messages.append(("assistant", response.content))

    except Exception as error:
        print("\nError:", error)

        # Remove failed user message
        messages.pop()