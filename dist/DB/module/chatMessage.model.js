"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatMessageModel = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const post_model_1 = require("./post.model");
const chatMessageSchema = new mongoose_1.default.Schema({
    chatId: { type: mongoose_1.default.Types.ObjectId, ref: "Chat" },
    messageId: { type: mongoose_1.default.Types.ObjectId, ref: "ChatMessage" },
    seenBy: [{
            at: { type: Date, required: true },
            by: { type: mongoose_1.default.Types.ObjectId, ref: "User", required: true }
        }],
    mentions: [{ type: mongoose_1.default.Types.ObjectId, ref: "User" }],
    attachments: [String],
    content: {
        type: String,
        required: function () {
            return !this.attachments?.length;
        }, minlength: 2, maxlength: 50000
    },
    createdBy: { type: mongoose_1.default.Types.ObjectId, ref: "User", required: true },
    reactions: [post_model_1.reactionSchema],
    deletedAt: Date,
}, {
    timestamps: true,
    autoIndex: true,
    strict: true,
    strictQuery: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});
chatMessageSchema.virtual("replies", {
    localField: "_id",
    foreignField: "messageId",
    ref: "ChatMessage",
});
chatMessageSchema.pre(["find", "findOne", "updateOne", "updateMany", "findOneAndUpdate"], function () {
    const query = { ...this.getFilter() };
    if (query.paranoid === false) {
        delete query.paranoid;
        this.setQuery(query);
    }
    else {
        delete query.paranoid;
        this.setQuery({ ...query, deletedAt: { $exists: false } });
    }
});
chatMessageSchema.pre(["deleteOne", "deleteMany", "findOneAndDelete"], function () {
    const query = { ...this.getFilter() };
    if (query.force === true) {
        delete query.force;
        this.setQuery(query);
    }
    else {
        delete query.force;
        this.setQuery({
            ...query,
            deletedAt: { $exists: true, $ne: null },
        });
    }
});
exports.ChatMessageModel = mongoose_1.default.models.ChatMessage || mongoose_1.default.model("ChatMessage", chatMessageSchema);
