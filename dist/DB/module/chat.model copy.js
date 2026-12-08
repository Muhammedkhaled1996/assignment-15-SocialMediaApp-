"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatModel = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const enum_1 = require("../../common/enum");
const ChatSchema = new mongoose_1.default.Schema({
    participants: [{ type: mongoose_1.default.Types.ObjectId, ref: "User ", required: true }],
    createdBy: { type: mongoose_1.default.Types.ObjectId, ref: "User", required: true },
    type: { type: Number, enum: enum_1.ChatTypeEnum, default: enum_1.ChatTypeEnum.INDIVIDUAL },
    groupImage: String,
    groupName: { type: String, required: function () { return this.type == enum_1.ChatTypeEnum.GROUP; } },
    deletedAt: Date,
    ChatId: { type: mongoose_1.default.Types.ObjectId, ref: "Chat" }
}, {
    timestamps: true,
    autoIndex: true,
    strict: true,
    strictQuery: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});
ChatSchema.virtual("replies", {
    localField: "_id",
    foreignField: "ChatId",
    ref: "Chat",
});
ChatSchema.pre(["find", "findOne", "updateOne", "updateMany", "findOneAndUpdate"], function () {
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
ChatSchema.pre(["deleteOne", "deleteMany", "findOneAndDelete"], function () {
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
exports.chatModel = mongoose_1.default.models.Chat || mongoose_1.default.model("Chat", ChatSchema);
