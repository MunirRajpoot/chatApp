import {Router} from 'express';
import Message from '../models/Message.js';
const router =Router();
// get all messages

router.get('/',async(req,res)=>{
    const limit = parseInt(req.query.limit) || 50;
    const messages = await Message.find().sort({createdAt:1}).limit(limit);
    res.json(messages);
})

export default router;