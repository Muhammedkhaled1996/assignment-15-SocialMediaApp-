"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommentModel = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const post_model_1 = require("./post.model");
const commentSchema = new mongoose_1.default.Schema({
    mentions: [{ type: mongoose_1.default.Types.ObjectId, ref: "User" }],
    attachments: [String],
    content: {
        type: String, required: function () {
            return !this.attachments?.length;
        }, minlength: 5, maxlength: 50000
    },
    createdBy: { type: mongoose_1.default.Types.ObjectId, ref: "User", required: true },
    reactions: [post_model_1.reactionSchema],
    deletedAt: Date,
    assetId: { type: String, required: true },
    postId: { type: mongoose_1.default.Types.ObjectId, ref: "Post", required: true },
    commentId: { type: mongoose_1.default.Types.ObjectId, ref: "Comment" }
}, {
    timestamps: true,
    autoIndex: true,
    strict: true,
    strictQuery: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});
commentSchema.virtual("replies", {
    localField: "_id",
    foreignField: "commentId",
    ref: "Comment",
    justOne: true
});
commentSchema.virtual("replies", {
    localField: "_id",
    foreignField: "commentId",
    ref: "Comment",
    justOne: true,
});
commentSchema.pre(["find", "findOne", "updateOne", "updateMany", "findOneAndUpdate"], function () {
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
commentSchema.pre(["deleteOne", "deleteMany", "findOneAndDelete"], function () {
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
exports.CommentModel = mongoose_1.default.models.Comment || mongoose_1.default.model("Comment", commentSchema);
