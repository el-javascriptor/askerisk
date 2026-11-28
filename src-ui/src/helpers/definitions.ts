export type ParseStatus = "TEXT" | "THOUGHT" | "TOOL";
export type ContinuityStatus = "COMPLETE" | "PENDING";

// this type will need to be updated to use the CJF (Chat JSON Format)
// TODO: Needs new CJF format
export interface Chat {
    role: "user" | "assistant";
    content: DataBundle[];
}

// a small piece of chat (text, thought, tools, etc)
export interface ChatFragment {
    content: string;
    type: ParseStatus;
    info: string; // this would contain the name of the tool;
    status: ContinuityStatus;
}

// just holds a coordinate
export interface PositionType {
    x: number;
    y: number;
}

// holds a coordinate and the cursor type (i-beam for text, block for commmand)
export interface CursorProps extends PositionType {
    commandMode: boolean;
    visible: boolean;
}

// The following types are related to what we receive from the backend
// during the stream. This is the new CJF (Bundle) format.
// A tool arrives twice with the same id: "running" when the model starts
// calling it, then "done" once it ran (see custom_types.py).
export type ToolStatus = "running" | "done";

export interface ToolBundle {
    type: "tool";
    id: string;
    status: ToolStatus;
    name: string;
    arguments: string;
    result: string;
}

export interface EventBundle {
    type: "event";
    status: "success" | "error";
    content: string;
}

export interface TokenBundle {
    type: "token";
    content: string
}

export type DataBundle = ToolBundle | EventBundle | TokenBundle;

// An app the /open command can launch (mirrors AppEntry in custom_types.py)
export interface AppEntry {
    name: string;          // what you type: /open <name>
    display_name: string;
    id: string;
    path: string;
}

export interface OpenAppResult {
    opened: AppEntry | null;
    matches: AppEntry[];
    error?: string;
}

// The following type defines the functionality that the commands can access.
export interface CommandScope {
    setChats: React.Dispatch<React.SetStateAction<Chat[]>>,
    useOllamaRef: React.RefObject<boolean>
}
