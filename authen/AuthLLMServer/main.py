import json
import time
import uuid
from threading import Thread

import torch
from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from transformers import AutoModelForCausalLM, AutoTokenizer, TextIteratorStreamer

MODEL_NAME = "Qwen/Qwen2.5-0.5B-Instruct"  # đổi tên mô hình ở đây

device = "cuda" if torch.cuda.is_available() else "cpu"
print(f"Đang nạp {MODEL_NAME} trên {device}...")

tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
model = AutoModelForCausalLM.from_pretrained(
    MODEL_NAME,
    torch_dtype=torch.float16 if device == "cuda" else torch.float32,
).to(device)
model.eval()
print("Đã nạp xong.")

app = FastAPI()


class Message(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    model: str | None = None
    messages: list[Message]
    max_tokens: int | None = 256
    temperature: float | None = 0.7
    stream: bool | None = False


@app.get("/v1/models")
def list_models():
    return {"object": "list", "data": [{"id": MODEL_NAME, "object": "model"}]}


def stream_answer(inputs, gen_kwargs):
    """Yields the answer in the OpenAI streaming format while the model writes it."""
    # The timeout ends the response if the generation thread fails.
    streamer = TextIteratorStreamer(
        tokenizer, skip_prompt=True, skip_special_tokens=True, timeout=120
    )
    Thread(
        target=model.generate,
        kwargs={**inputs, **gen_kwargs, "streamer": streamer},
        daemon=True,
    ).start()

    chunk_id = f"chatcmpl-{uuid.uuid4().hex}"
    created = int(time.time())

    def to_event(delta, finish_reason=None):
        chunk = {
            "id": chunk_id,
            "object": "chat.completion.chunk",
            "created": created,
            "model": MODEL_NAME,
            "choices": [{"index": 0, "delta": delta, "finish_reason": finish_reason}],
        }
        return f"data: {json.dumps(chunk, ensure_ascii=False)}\n\n"

    yield to_event({"role": "assistant", "content": ""})
    for text in streamer:
        if text:
            yield to_event({"content": text})
    yield to_event({}, "stop")
    yield "data: [DONE]\n\n"


@app.post("/v1/chat/completions")
def chat(req: ChatRequest):
    messages = [{"role": m.role, "content": m.content} for m in req.messages]

    prompt = tokenizer.apply_chat_template(
        messages, tokenize=False, add_generation_prompt=True
    )
    inputs = tokenizer(prompt, return_tensors="pt").to(device)

    temperature = req.temperature or 0.0
    gen_kwargs = {"max_new_tokens": req.max_tokens or 256}
    if temperature > 0:
        gen_kwargs.update(do_sample=True, temperature=temperature)
    else:
        gen_kwargs.update(do_sample=False)

    if req.stream:
        return StreamingResponse(
            stream_answer(inputs, gen_kwargs), media_type="text/event-stream"
        )

    with torch.no_grad():
        output = model.generate(**inputs, **gen_kwargs)

    new_tokens = output[0][inputs["input_ids"].shape[1]:]
    text = tokenizer.decode(new_tokens, skip_special_tokens=True)

    prompt_tokens = inputs["input_ids"].shape[1]
    completion_tokens = len(new_tokens)

    return {
        "id": f"chatcmpl-{uuid.uuid4().hex}",
        "object": "chat.completion",
        "created": int(time.time()),
        "model": MODEL_NAME,
        "choices": [{
            "index": 0,
            "message": {"role": "assistant", "content": text},
            "finish_reason": "stop",
        }],
        "usage": {
            "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens,
            "total_tokens": prompt_tokens + completion_tokens,
        },
    }