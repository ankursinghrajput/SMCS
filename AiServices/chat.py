import os
from dotenv import load_dotenv

from langchain_huggingface import (
    HuggingFaceEndpoint,
    ChatHuggingFace
)

# Load environment variables
load_dotenv()

# Get Hugging Face token
hf_token = os.getenv("HUGGINGFACEHUB_API_TOKEN")

if not hf_token:
    raise ValueError("Hugging Face token not found in .env")

# Connect to Hugging Face model
llm = HuggingFaceEndpoint(
    repo_id="Qwen/Qwen4-35B-A3B",
    task="text-generation",
    max_new_tokens=300,
    temperature=0.7,
    huggingfacehub_api_token=hf_token,
)
# Convert LLM into a chat model
chat = ChatHuggingFace(llm=llm)

# Start terminal chatbot
messages = [
    (
        "system",
        "You are a helpful AI assistant. "
        "Explain things in simple words."
    )
]

print("\n===== LangChain + Mistral Chat =====")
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
