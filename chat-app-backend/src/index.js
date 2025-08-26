import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import messagesRouter from './routes/messages.js';
import Message from './models/Message.js';

dotenv.config();
const app = express();

// Allow multiple client origins (comma-separated in env)
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim());

app.use(
    cors({
        origin: allowedOrigins,
        credentials: true,
    })
);

app.use(express.json());

// Health check
app.get('/', (req, res) => {
    res.send('Server is running...');
});

// REST routes
app.use('/api/messages', messagesRouter);

// HTTP server + Socket.IO
const server = createServer(app);
const io = new Server(server, {
    cors: {
        origin: allowedOrigins,
        methods: ['GET', 'POST'],
    },
});

io.on('connection', (socket) => {
    console.log('socket connected', socket.id);

    socket.on('send-message', async (payload) => {
        try {
            const { text, username } = payload || {};
            if (!text || !username) return;

            const doc = await Message.create({ text, username });

            const message = {
                _id: doc._id.toString(),
                text: doc.text,
                username: doc.username,
                createdAt: doc.createdAt,
            };

            // Broadcast to everyone (including sender)
            io.emit('receive-message', message);
        } catch (error) {
            console.log('send-message error', error.message);
        }
    });

    socket.on('disconnect', () => {
        console.log('socket disconnected', socket.id);
    });
});

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || '';

mongoose
    .connect(MONGO_URI)
    .then(() => {
        console.log('MongoDB connected');
        server.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    })
    .catch((error) => {
        console.log('MongoDB connection error', error.message);
        process.exit(1);
    });
