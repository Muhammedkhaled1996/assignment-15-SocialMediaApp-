import mongoose, { HydratedDocument } from "mongoose";
import { INotification } from "../../common/interface";
import { NotificationsTypesEnum } from "../../common/enum/notificationTypes.enum";

const notificationSchema = new mongoose.Schema<INotification>(
  {
    recipient_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    sender_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: Number, enum: NotificationsTypesEnum, required: true },
    target_id: { type: mongoose.Schema.Types.ObjectId, required: true },
    is_read: Date,
  },
  {
    timestamps: true,
    autoIndex: true,
    strict: true,
    strictQuery: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

notificationSchema.index({ recipient_id: 1, createdAt: -1 });

export const NotificationModel =
  mongoose.models.Notification || mongoose.model<INotification>("Notification", notificationSchema);
export type HNotification = HydratedDocument<INotification>;
