import { DatabaseRepository } from "./base.repository";
import { INotification } from "../interface";
import { NotificationModel } from "../../DB/module/notification.model";

export class NotificationRepository extends DatabaseRepository<INotification> {
  constructor() {
    super(NotificationModel);
  }
}
