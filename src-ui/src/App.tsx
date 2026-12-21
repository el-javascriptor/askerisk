import { useEffect, useRef } from 'react'
import { useChats } from './hooks/useChats.ts'
import './App.css'
import ChatBar from './components/chatbar'
import { ChatItem } from './components/chatresponse'

// how close to the bottom (in px) still counts as "at the bottom"
const STICK_THRESHOLD = 40;

function App() {

    const { chats, process_prompt } = useChats();

    const pendingChat = chats.at(-1)?.content.at(-1)?.type != "event";

    const chatHolderRef = useRef<HTMLDivElement>(null);

    // whether to follow new content down. Turns off when the user scrolls up
    // to reread, and back on when they scroll to the bottom or send a prompt.
    const stickToBottomRef = useRef(true);

    // every new chat or streamed token changes `chats`, so follow it down
    useEffect(() => {
        const holder = chatHolderRef.current;

        if (holder && stickToBottomRef.current) {
            holder.scrollTop = holder.scrollHeight;
        }
    }, [chats]);

    function handleScroll() {
        const holder = chatHolderRef.current;

        if (!holder) return;

        const distanceFromBottom = holder.scrollHeight - holder.scrollTop - holder.clientHeight;
        stickToBottomRef.current = distanceFromBottom < STICK_THRESHOLD;
    }

    function generateResponse(prompt: string, overwritePrompt: Function) {

        stickToBottomRef.current = true;

        const new_prompt = process_prompt(prompt);

        overwritePrompt(new_prompt);
    }

    return <>
        <div className='main'>
            <div className={`chat-area ${chats.length > 0 ? 'active-chat' : ''}`}>
                {chats.length > 0 &&
                    <div className='chat-panel'>
                        <div ref={chatHolderRef} onScroll={handleScroll} className='chat-scroll'>
                            {
                                chats.map((chat, index) => {
                                    return <ChatItem bundles={chat.content} key={index} role={chat.role} show_loading_animation={index == chats.length - 1 && pendingChat == true} />
                                })
                            }
                            <div className='invisibleScrollElement' />
                        </div>
                    </div>
                }
            </div>
            <ChatBar generateResponse={generateResponse} />
        </div>
    </>
}

export default App
