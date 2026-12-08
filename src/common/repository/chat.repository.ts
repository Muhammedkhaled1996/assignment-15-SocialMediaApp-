import { DatabaseRepository } from "./base.repository";
import { IChat } from "../interface";
import { ChatModel } from "../../DB/module";

export class ChatRepository extends DatabaseRepository<IChat> {
  constructor() {
    super(ChatModel);
  }
}
