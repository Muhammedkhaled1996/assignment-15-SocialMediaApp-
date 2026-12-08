"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatMessageRepository = void 0;
const base_repository_1 = require("./base.repository");
const module_1 = require("../../DB/module");
class ChatMessageRepository extends base_repository_1.DatabaseRepository {
    constructor() {
        super(module_1.ChatMessageModel);
    }
}
exports.ChatMessageRepository = ChatMessageRepository;
