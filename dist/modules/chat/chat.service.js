"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatService = exports.ChatService = void 0;
const enum_1 = require("../../common/enum");
const followStatus_enum_1 = require("../../common/enum/followStatus.enum");
const exception_1 = require("../../common/exception");
const repository_1 = require("../../common/repository");
const chatMessage_repository_1 = require("../../common/repository/chatMessage.repository");
const service_1 = require("../../common/service");
const chat_repository_1 = require("./../../common/repository/chat.repository");
class ChatService {
    userRepository;
    chatRepository;
    chatMessageRepository;
    cloudService;
    localService;
    constructor() {
        this.userRepository = new repository_1.UserRepository();
        this.chatRepository = new chat_repository_1.ChatRepository();
        this.chatMessageRepository = new chatMessage_repository_1.ChatMessageRepository();
        this.cloudService = service_1.cloudService;
        this.localService = service_1.localService;
    }
    async sendMessage({ content, sendTo }, user) {
        console.log({ content, sendTo, senderId: user._id });
        const friend = await this.userRepository.findOne({
            filter: {
                _id: sendTo,
                followers: {
                    $elemMatch: {
                        id: user._id,
                        status: followStatus_enum_1.FollowStatus.ACCEPTED
                    }
                }
            }
        });
        if (!friend) {
            throw new exception_1.NotFoundException("Invalid friend");
        }
        let chat = await this.chatRepository.findOne({
            filter: {
                participants: { $all: [friend._id, user._id] },
                type: enum_1.ChatTypeEnum.INDIVIDUAL
            }
        });
        if (!chat) {
            chat = await this.chatRepository.createOne({
                data: {
                    participants: [friend._id, user._id],
                    type: enum_1.ChatTypeEnum.INDIVIDUAL,
                    createdBy: user._id
                }
            });
        }
        const message = await this.chatMessageRepository.createOne({
            data: {
                chatId: chat?._id,
                content,
                createdBy: user._id
            }
        });
        return message.toJSON();
    }
    async sendGroupMessage({ content, groupId }, user) {
        let chat = await this.chatRepository.findOne({
            filter: {
                _id: groupId,
                participants: { $elemMatch: { $eq: user._id } },
                type: enum_1.ChatTypeEnum.GROUP
            }
        });
        if (!chat) {
            throw new exception_1.ForbiddenException("Invalid chatting group");
        }
        const message = await this.chatMessageRepository.createOne({
            data: {
                chatId: chat?._id,
                content,
                createdBy: user._id
            }
        });
        return message.toJSON();
    }
    async getOvoChat({ page, limit, friendId }, user) {
        let chat = await this.chatRepository.findOne({
            filter: {
                participants: { $all: [friendId, user._id] },
                type: enum_1.ChatTypeEnum.INDIVIDUAL
            }
        });
        if (!chat) {
            throw new exception_1.NotFoundException("Invalid chat");
        }
        const chats = await this.chatMessageRepository.paginate({
            filter: {
                chatId: chat._id
            },
            page: Number(page),
            limit: Number(limit),
            options: {
                sort: { createdAt: -1 },
                populate: [{
                        path: "createdBy"
                    }]
            },
        });
        return chats;
    }
    async getOvmChat({ page, limit, groupId }, user) {
        let chat = await this.chatRepository.findOne({
            filter: {
                participants: { $elemMatch: { $eq: user._id } },
                type: enum_1.ChatTypeEnum.GROUP
            }
        });
        if (!chat) {
            throw new exception_1.NotFoundException("Invalid chat");
        }
        const chats = await this.chatMessageRepository.paginate({
            filter: {
                chatId: chat._id
            },
            page: Number(page),
            limit: Number(limit),
            options: {
                sort: { createdAt: -1 },
                populate: [{
                        path: "createdBy"
                    }]
            },
        });
        return chats;
    }
    async createChattingGroup(user, { groupName, participants }, file) {
        const friends = await this.userRepository.find({
            filter: {
                _id: { $in: participants },
                followers: {
                    $elemMatch: { id: user._id, status: followStatus_enum_1.FollowStatus.ACCEPTED }
                }
            }
        });
        if (friends.length !== participants.length) {
            throw new exception_1.NotFoundException("Invalid participant");
        }
        const chatGroup = await this.chatRepository.createOne({
            data: {
                participants: [...participants, user._id],
                createdBy: user._id,
                groupName,
                groupImage: file ? await service_1.cloudService.uploadAsset({ file }) : undefined,
                type: enum_1.ChatTypeEnum.GROUP
            }
        });
        return chatGroup.toJSON();
    }
    async join_room(roomId, user) {
        const chat = await this.chatRepository.findOne({
            filter: { _id: roomId, participants: { $elemMatch: { $eq: user._id } } },
        });
        if (!chat) {
            throw new exception_1.ForbiddenException("not allowed");
        }
    }
}
exports.ChatService = ChatService;
exports.chatService = new ChatService();
