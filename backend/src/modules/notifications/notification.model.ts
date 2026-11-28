import { Schema, Types, model, type HydratedDocument, type Model } from 'mongoose';
import { applyJsonTransform } from '../../utils/mongoose';

export const NOTIFICATION_TYPES = [
  'order',
  'listing',
  'product',
  'system',
  'moderation',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export interface INotificationData {
  orderId?: Types.ObjectId | null;
  productId?: Types.ObjectId | null;
  reportId?: Types.ObjectId | null;
}

export interface INotification {
  recipient: Types.ObjectId;
  type: NotificationType;
  title: string;
  body: string;
  data?: INotificationData;
  readAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type NotificationDocument = HydratedDocument<INotification>;
export type NotificationModel = Model<INotification>;

const notificationDataSchema = new Schema<INotificationData>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', default: null },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', default: null },
    reportId: { type: Schema.Types.ObjectId, ref: 'Report', default: null },
  },
  { _id: false },
);

const notificationSchema = new Schema<INotification, NotificationModel>(
  {
    recipient: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    body: { type: String, required: true, trim: true, maxlength: 500 },
    data: { type: notificationDataSchema, default: () => ({}) },
    readAt: { type: Date, default: null },
  },
  { timestamps: true },
);

notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, readAt: 1 });

applyJsonTransform(notificationSchema);

export const Notification = model<INotification, NotificationModel>(
  'Notification',
  notificationSchema,
);
