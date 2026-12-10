import os
from fastapi import FastAPI
from dotenv import load_dotenv
from mistralai.client import Mistral

load_dotenv()

app = FastAPI()

client = Mistral(
    api_key=os.getenv("MISTRAL_API_KEY")
)

@app.get("/")
def home():
    return {"message": "AI Service Running"}

@app.get("/chat")
def chat():

    response = client.chat.complete(
        model="mistral-medium-latest",
        messages=[
            {
                "role": "user",
                "content": "Hello, introduce yourself"
            }
        ]
    )

    return {
        "reply": response.choices[0].message.content
    }