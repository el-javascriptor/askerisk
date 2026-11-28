from typing import TypedDict, Literal, Dict, Any
from collections.abc import Generator

Role = Literal["user", "assistant", "system", "tool"]
Status = Literal["success", "error"]

# represents a single message
class Message(TypedDict):
    role: Role
    content: str

class ToolData(TypedDict):
    name: str
    arguments: Dict[str, Any]

# FIXME: Deprecated
class Data(TypedDict):
    content: str
    tool: bool
    tool_data: ToolData | None

class ToolMessage(TypedDict):
    type: str
    name: str
    call_id: str
    result: str

# the following types refer to the types of data passed
# between the different modules, and eventually from the server to
# the front end. This is the new CJF format.

# INFO: Tool microtype (tool calls, and thoughts)
# A tool is sent twice with the same id: once as "running" when the model
# starts calling it (arguments and result empty), and once as "done" after
# it ran. The front end replaces the running bundle with the done one.
ToolStatus = Literal["running", "done"]

class ToolBundle(TypedDict):
    type: Literal["tool"]
    id: str
    status: ToolStatus
    name: str
    arguments: str
    result: str

# INFO: Event microtype (success, failure)
class EventBundle(TypedDict):
    type: Literal["event"]
    status: Status
    content: str

# INFO: Token microtype (may contain more than one token)
class TokenBundle(TypedDict):
    type: Literal["token"]
    content: str

type DataBundle = ToolBundle | EventBundle | TokenBundle

# import types
History = list[Message]

TokenGenerator = Generator[str, None, None]
ObjectTokenGenerator = Generator[DataBundle, None, None]

ModelStreamOption = Literal['gemini', 'ollama']

class InteractionToolCall(TypedDict):
    tool_called: str | None
    tool_arguments: str
    tool_call_id: str | None

# The following three classes apply to the Interaction Processing
class InteractionToken(TypedDict):
    event: Literal["token"]
    content: str

class InteractionToolCallStarted(TypedDict):
    event: Literal["tool_call_started"]
    name: str
    id: str

class InteractionToolCallEnded(TypedDict):
    event: Literal["tool_call_ended"]

class InteractionSkip(TypedDict):
    event: Literal["skip"]

type InteractionProcessResult = InteractionToken | InteractionToolCallStarted | InteractionToolCallEnded | InteractionSkip

# an app the /open command can launch
class AppEntry(TypedDict):
    name: str          # what you type: /open <name>
    display_name: str  # the Name= from the desktop file
    id: str            # the desktop id, e.g. org.kde.dolphin.desktop
    path: str          # where the desktop file lives

class WebResult(TypedDict):
    title: str
    url: str
    body: str

