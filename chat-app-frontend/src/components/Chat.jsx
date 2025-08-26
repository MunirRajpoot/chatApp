import { useEffect, useRef, useState } from "react";
import http from "../lib/http";
import { socket } from "../lib/socket";

export default function Chat() {
    const [username, setUsername] = useState("");
    const [ready, setReady] = useState(false);
    const [text, setText] = useState("");
    const [messages, setMessages] = useState([]);
    const endRef = useRef(null);

    // helper to start the chat (set auth then mark ready)
    const startChat = () => {
        if (!username.trim()) return;
        socket.auth = { username }; // pass username info to server (optional)
        setReady(true);
    };

    // Load previous messages once when ready
    useEffect(() => {
        if (!ready) return;
        (async () => {
            try {
                const { data } = await http.get("/api/messages?limit=50"); // axios returns { data }
                setMessages(data);
            } catch (error) {
                console.log("load messages error", error?.message || error);
            }
        })();
    }, [ready]);

    // Connect socket and subscribe when ready
    useEffect(() => {
        if (!ready) return;

        socket.connect(); // because autoConnect was false

        const onReceive = (msg) => {
            setMessages((prev) => [...prev, msg]);
        };

        socket.on("receive-message", onReceive);

        // optional: log connect / disconnect
        const onConnect = () => console.log("socket connected (client):", socket.id);
        const onDisconnect = () => console.log("socket disconnected (client)");
        socket.on("connect", onConnect);
        socket.on("disconnect", onDisconnect);

        return () => {
            socket.off("receive-message", onReceive);
            socket.off("connect", onConnect);
            socket.off("disconnect", onDisconnect);
            socket.disconnect();
        };
    }, [ready]);

    // Auto scroll to bottom on new message
    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const handleSend = () => {
        const trimmed = text.trim();
        if (!trimmed) return;
        // NOTE: make sure event name matches server; server expects "send-message"
        socket.emit("send-message", { text: trimmed, username });
        setText("");
    };

    if (!ready) {
        return (
            <div className="bg-white rounded-2xl shadow p-6">
                <label className="block text-sm font-medium mb-2">Choose a username</label>
                <div className="flex gap-2">
                    <input
                        className="flex-1 border rounded-xl px-3 py-2 outline-none focus:ring w-full"
                        placeholder="e.g. munir"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && username.trim() && startChat()}
                    />
                    <button
                        className="px-4 py-2 rounded-xl bg-blue-600 text-white disabled:opacity-50"
                        disabled={!username.trim()}
                        onClick={startChat}
                    >
                        Continue
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-2xl shadow p-4">
            <div className="flex items-center justify-between mb-3">
                <div className="font-semibold">
                    Logged in as <span className="text-blue-600">{username}</span>
                </div>
            </div>

            <div className="h-80 overflow-y-auto border rounded-xl p-3 bg-gray-50">
                {messages.map((m, idx) => (
                    <div
                        key={m._id ?? idx}
                        className={`mb-2 ${m.username === username ? "text-right" : "text-left"}`}
                    >
                        <div className="text-xs text-gray-500 mb-0.5">
                            {m.username} • {new Date(m.createdAt || Date.now()).toLocaleTimeString()}
                        </div>
                        <div
                            className={`inline-block px-3 py-2 rounded-2xl ${m.username === username ? "bg-blue-600 text-white" : "bg-white border"
                                }`}
                        >
                            {m.text}
                        </div>
                    </div>
                ))}
                <div ref={endRef} />
            </div>

            <div className="mt-3 flex gap-2">
                <input
                    className="flex-1 border rounded-xl px-3 py-2 outline-none focus:ring"
                    placeholder="Type a message and press Enter"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSend()}
                />
                <button
                    className="px-4 py-2 rounded-xl bg-blue-600 text-white disabled:opacity-50"
                    disabled={!text.trim()}
                    onClick={handleSend}
                >
                    Send
                </button>
            </div>
        </div>
    );
}
