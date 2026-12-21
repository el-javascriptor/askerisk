import { useChats } from './hooks/useChats.ts'
import './App.css'
import ChatBar from './components/chatbar'
import { CardStack } from './components/cardStack'

function App() {

    const { chats, process_prompt } = useChats();

    const pendingChat = chats.at(-1)?.content.at(-1)?.type != "event";

    function generateResponse(prompt: string, overwritePrompt: Function) {

        const new_prompt = process_prompt(prompt);

        overwritePrompt(new_prompt);
    }

    return <>
        <div className='main'>
            <div className={`chat-area ${chats.length > 0 ? 'active-chat' : ''}`}>
                <CardStack chats={chats} pendingChat={pendingChat} />
            </div>
            <ChatBar generateResponse={generateResponse} />
        </div>
    </>
}

export default App
