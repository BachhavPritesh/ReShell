import { Schema, Types, model, type HydratedDocument, type Model } from 'mongoose';
import { applyJsonTransform } from '../../utils/mongoose';

export interface IWishlistItem {
  user: Types.ObjectId;
  product: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type WishlistItemDocument = HydratedDocument<IWishlistItem>;
export type WishlistItemModel = Model<IWishlistItem>;

const wishlistSchema = new Schema<IWishlistItem, WishlistItemModel>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  },
  { timestamps: true },
);

wishlistSchema.index({ user: 1, product: 1 }, { unique: true });

applyJsonTransform(wishlistSchema);

export const WishlistItem = model<IWishlistItem, WishlistItemModel>(
  'WishlistItem',
  wishlistSchema,
);
