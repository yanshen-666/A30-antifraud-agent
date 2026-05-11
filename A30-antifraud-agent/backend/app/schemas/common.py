from pydantic import BaseModel

class ApiResponse(BaseModel):
    code: int = 0
    message: str = "ok"
    data: object | list | dict | None = None


def success(data=None, message: str = "ok"):
    return {
        "code": 0,
        "message": message,
        "data": data,
    }
