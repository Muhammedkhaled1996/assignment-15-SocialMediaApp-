import { ChatTypeEnum } from "../../common/enum";
import { FollowStatus } from "../../common/enum/followStatus.enum";
import { ForbiddenException, NotFoundException } from "../../common/exception";
import { IChatMessage, IPagination } from "../../common/interface";
import { UserRepository } from "../../common/repository";
import { ChatMessageRepository } from "../../common/repository/chatMessage.repository";
import { cloudService, CloudService, localService, LocalService } from "../../common/service";
import { IFile } from "../../common/types/file.type";
import { HChatMessage, HUser } from "../../DB/module";
import { listPostDto } from "../posts/dto/post.dto";
import { ChatRepository } from './../../common/repository/chat.repository';
import { string } from 'zod';

export class ChatService {
    private userRepository: UserRepository;
    private chatRepository: ChatRepository;
    private chatMessageRepository: ChatMessageRepository;
    private readonly cloudService: CloudService;
    private readonly localService: LocalService;
    constructor() {
        this.userRepository = new UserRepository();
        this.chatRepository = new ChatRepository();
        this.chatMessageRepository = new ChatMessageRepository();
        this.cloudService = cloudService;
        this.localService = localService;
    }

    async sendMessage({ content, sendTo }: { content: string, sendTo: string }, user: HUser): Promise<IChatMessage> {
        console.log({ content, sendTo, senderId: user._id });

        const friend = await this.userRepository.findOne({
            filter: {
                _id: sendTo,
                followers: {
                    $elemMatch: {
                        id: user._id,
                        status: FollowStatus.ACCEPTED
                    }
                }
            }
        })

        if (!friend) {
            throw new NotFoundException("Invalid friend")
        }

        let chat = await this.chatRepository.findOne({
            filter: {
                participants: { $all: [friend._id, user._id] },
                type: ChatTypeEnum.INDIVIDUAL
            }
        })

        if (!chat) {
            chat = await this.chatRepository.createOne({
                data: {
                    participants: [friend._id, user._id],
                    type: ChatTypeEnum.INDIVIDUAL,
                    createdBy: user._id
                }
            })
        }

        const message = await this.chatMessageRepository.createOne({
            data: {
                chatId: chat?._id,
                content,
                createdBy: user._id
            }
        })

        return message.toJSON()
    }

    async sendGroupMessage({ content, groupId }: { content: string, groupId: string }, user: HUser): Promise<IChatMessage> {

        let chat = await this.chatRepository.findOne({
            filter: {
                _id: groupId,
                participants: { $elemMatch: { $eq: user._id } },
                type: ChatTypeEnum.GROUP
            }
        })

        if (!chat) {
            throw new ForbiddenException("Invalid chatting group")
        }

        const message = await this.chatMessageRepository.createOne({
            data: {
                chatId: chat?._id,
                content,
                createdBy: user._id
            }
        })


        return message.toJSON()
    }

    // get chatMessages
    async getOvoChat({ page, limit, friendId }: listPostDto['query'] & { friendId: string }, user: HUser): Promise<IPagination<HChatMessage>> {

        let chat = await this.chatRepository.findOne({
            filter: {
                participants: { $all: [friendId, user._id] },
                type: ChatTypeEnum.INDIVIDUAL
            }
        })

        if (!chat) {
            throw new NotFoundException("Invalid chat")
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

    // get chatMessages
    async getOvmChat({ page, limit, groupId }: listPostDto['query'] & { groupId: string }, user: HUser): Promise<IPagination<HChatMessage>> {

        let chat = await this.chatRepository.findOne({
            filter: {
                participants: { $elemMatch: { $eq: user._id } },
                type: ChatTypeEnum.GROUP
            }
        })

        if (!chat) {
            throw new NotFoundException("Invalid chat")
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

    async createChattingGroup(user: HUser, { groupName, participants }: { participants: string[], groupName: string }, file?: IFile) {

        const friends = await this.userRepository.find({
            filter: {
                _id: { $in: participants },
                followers: {
                    $elemMatch: { id: user._id, status: FollowStatus.ACCEPTED }
                }
            }
        });

        if (friends.length !== participants.length) {
            throw new NotFoundException("Invalid participant")
        }

        const chatGroup = await this.chatRepository.createOne({
            data: {
                participants: [...participants, user._id],
                createdBy: user._id,
                groupName,
                groupImage: file ? await cloudService.uploadAsset({ file }) : undefined,
                type: ChatTypeEnum.GROUP
            }
        })

        return chatGroup.toJSON()

    }

    async join_room(roomId: string, user: HUser) {
        const chat = await this.chatRepository.findOne({
            filter: { _id: roomId, participants: { $elemMatch: { $eq: user._id } } },
        })

        if (!chat) {
            throw new ForbiddenException("not allowed")
        }
    }
}

export const chatService = new ChatService()

