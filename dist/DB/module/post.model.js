"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PostModel = exports.reactionSchema = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const enum_1 = require("../../common/enum");
exports.reactionSchema = new mongoose_1.default.Schema({
    reaction: { type: Number, enum: enum_1.ReactionEnum, default: enum_1.ReactionEnum.LIKE },
    createdBy: { type: mongoose_1.default.Types.ObjectId, ref: "User", required: true },
}, {
    timestamps: true,
    autoIndex: true,
    strict: true,
    strictQuery: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});
const postSchema = new mongoose_1.default.Schema({
    sharedBy: [{ type: mongoose_1.default.Types.ObjectId, ref: "User" }],
    mentions: [{ type: mongoose_1.default.Types.ObjectId, ref: "User" }],
    allowShare: Boolean,
    attachments: [String],
    content: {
        type: String, required: function () {
            return !this.attachments?.length;
        }, minlength: 5, maxlength: 500000
    },
    createdBy: { type: mongoose_1.default.Types.ObjectId, ref: "User", required: true },
    privacy: { type: Number, enum: enum_1.PrivacyEnum, default: enum_1.PrivacyEnum.PUBLIC },
    reactions: [exports.reactionSchema],
    deletedAt: Date,
    assetId: { type: String, required: true }
}, {
    timestamps: true,
    autoIndex: true,
    strict: true,
    strictQuery: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});
postSchema.virtual("comments", {
    localField: "_id",
    foreignField: "postId",
    ref: "Comment",
    justOne: true
});
postSchema.pre(["find", "findOne", "updateOne", "updateMany", "findOneAndUpdate"], function () {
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
postSchema.pre(["deleteOne", "deleteMany", "findOneAndDelete"], function () {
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
exports.PostModel = mongoose_1.default.models.Post || mongoose_1.default.model("Post", postSchema);
