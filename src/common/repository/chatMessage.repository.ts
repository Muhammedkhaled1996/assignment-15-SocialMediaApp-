import { DatabaseRepository } from "./base.repository";
import { ChatMessageModel } from "../../DB/module";
import { IChatMessage } from "../interface";

export class ChatMessageRepository extends DatabaseRepository<IChatMessage> {
  constructor() {
    super(ChatMessageModel);
  }
}
