import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/useAuthStore';
import { getRestaurants } from '../../services/restaurantApi';
import { getReviews, replyToReview } from '../../services/reviewApi';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { format } from 'date-fns';
import {
  HiOutlineStar, HiStar, HiOutlineChatAlt2, HiOutlineReply,
  HiOutlineX, HiOutlineFilter,
} from 'react-icons/hi';
import type { IReview } from '@shared/types';

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i =>
        i <= rating
          ? <HiStar key={i} className="w-4 h-4 text-yellow-400" />
          : <HiOutlineStar key={i} className="w-4 h-4 text-gray-300" />
      )}
    </div>
  );
}

function ReplyModal({ review, onClose }: { review: IReview; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [replyText, setReplyText] = useState(review.reply || '');

  const replyMutation = useMutation({
    mutationFn: () => replyToReview(review._id, replyText),
    onSuccess: () => {
      toast.success('Reply posted!');
      queryClient.invalidateQueries({ queryKey: ['chef-reviews'] });
      onClose();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to post reply'),
  });

  const user = review.user as any;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-lg"
      >
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-xl font-bold text-dark">Reply to Review</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
            <HiOutlineX className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6">
          {/* Original review */}
          <div className="bg-gray-50 rounded-2xl p-4 mb-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                {user?.name?.charAt(0)?.toUpperCase() || '?'}
              </div>
              <div>
                <p className="font-semibold text-dark text-sm">{user?.name || 'Customer'}</p>
                <StarRating rating={review.rating} />
              </div>
            </div>
            <p className="text-gray-600 text-sm">{review.comment}</p>
          </div>

          <div className="mb-5">
            <label className="block text-sm font-semibold text-dark mb-2">Your Reply</label>
            <textarea
              value={replyText}
              onChange={(e: { target: HTMLTextAreaElement }) => setReplyText(e.target.value)}
              rows={4}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all resize-none bg-gray-50"
              placeholder="Thank you for your feedback..."
            />
          </div>

          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-600 font-semibold hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button
              onClick={() => replyMutation.mutate()}
              disabled={replyMutation.isPending || !replyText.trim()}
              className="flex-1 py-3 rounded-xl bg-primary text-white font-bold hover:bg-primary/90 transition-colors disabled:opacity-60 shadow-lg shadow-primary/20"
            >
              {replyMutation.isPending ? 'Posting...' : review.reply ? 'Update Reply' : 'Post Reply'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default function ChefReviewsPage() {
  const { user } = useAuthStore();
  const [replyTarget, setReplyTarget] = useState<IReview | null>(null);
  const [filter, setFilter] = useState<'all' | 'replied' | 'pending'>('all');

  const { data: restaurantData } = useQuery({
    queryKey: ['chef-restaurant', user?._id],
    queryFn: () => getRestaurants({ owner: user?._id }),
    enabled: !!user?._id,
  });
  const restaurant = restaurantData?.data?.[0];

  const { data: reviewsData, isLoading } = useQuery({
    queryKey: ['chef-reviews', restaurant?._id],
    queryFn: () => getReviews(restaurant!._id),
    enabled: !!restaurant?._id,
  });
  const reviews: IReview[] = reviewsData?.data || [];

  const filtered = reviews.filter(r => {
    if (filter === 'replied') return !!r.reply;
    if (filter === 'pending') return !r.reply;
    return true;
  });

  const avgRating = reviews.length
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : '0.0';

  const ratingCounts = [5, 4, 3, 2, 1].map(star => ({
    star,
    count: reviews.filter(r => r.rating === star).length,
    pct: reviews.length ? Math.round((reviews.filter(r => r.rating === star).length / reviews.length) * 100) : 0,
  }));

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-dark">Reviews</h1>
        <p className="text-gray-500 mt-1">{restaurant?.name}</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Overall rating */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col items-center justify-center text-center">
          <p className="text-6xl font-black text-dark mb-1">{avgRating}</p>
          <div className="flex items-center gap-1 mb-2">
            {[1, 2, 3, 4, 5].map(i => (
              <HiStar key={i} className={`w-5 h-5 ${i <= Math.round(Number(avgRating)) ? 'text-yellow-400' : 'text-gray-200'}`} />
            ))}
          </div>
          <p className="text-gray-500 text-sm">{reviews.length} reviews</p>
        </div>

        {/* Rating breakdown */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h3 className="font-bold text-dark mb-4">Rating Breakdown</h3>
          <div className="space-y-3">
            {ratingCounts.map(({ star, count, pct }) => (
              <div key={star} className="flex items-center gap-3">
                <div className="flex items-center gap-1 w-16 flex-shrink-0">
                  <span className="text-sm font-semibold text-dark">{star}</span>
                  <HiStar className="w-3.5 h-3.5 text-yellow-400" />
                </div>
                <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.8, delay: 0.1 }}
                    className="h-full bg-yellow-400 rounded-full"
                  />
                </div>
                <span className="text-xs text-gray-500 w-12 text-right">{count} ({pct}%)</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-6">
        <HiOutlineFilter className="w-4 h-4 text-gray-400" />
        {(['all', 'pending', 'replied'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all capitalize ${
              filter === f
                ? 'bg-primary text-white shadow-md shadow-primary/20'
                : 'bg-white border border-gray-200 text-gray-600 hover:border-primary hover:text-primary'
            }`}
          >
            {f}
            {f === 'pending' && reviews.filter(r => !r.reply).length > 0 && (
              <span className="ml-1.5 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5 font-bold">
                {reviews.filter(r => !r.reply).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-white rounded-2xl border border-gray-100 p-6 animate-pulse">
              <div className="flex gap-4">
                <div className="w-12 h-12 bg-gray-100 rounded-full" />
                <div className="flex-1 space-y-3">
                  <div className="h-4 bg-gray-100 rounded w-32" />
                  <div className="h-3 bg-gray-100 rounded w-20" />
                  <div className="h-3 bg-gray-100 rounded w-full" />
                  <div className="h-3 bg-gray-100 rounded w-4/5" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty */}
      {!isLoading && filtered.length === 0 && (
        <div className="bg-white rounded-3xl border border-gray-100 p-16 text-center shadow-sm">
          <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <HiOutlineChatAlt2 className="w-10 h-10 text-gray-300" />
          </div>
          <h3 className="text-xl font-bold text-dark mb-2">No reviews yet</h3>
          <p className="text-gray-500">Customer reviews will appear here.</p>
        </div>
      )}

      {/* Reviews list */}
      {!isLoading && filtered.length > 0 && (
        <div className="space-y-4">
          {filtered.map((review, index) => {
            const reviewer = review.user as any;
            return (
              <motion.div
                key={review._id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"
              >
                <div className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center text-primary font-bold text-lg flex-shrink-0">
                        {reviewer?.name?.charAt(0)?.toUpperCase() || '?'}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-3 flex-wrap mb-1">
                          <span className="font-bold text-dark">{reviewer?.name || 'Customer'}</span>
                          <StarRating rating={review.rating} />
                          <span className="text-xs text-gray-400">
                            {format(new Date(review.createdAt), 'MMM dd, yyyy')}
                          </span>
                        </div>
                        <p className="text-gray-600 text-sm leading-relaxed">{review.comment}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setReplyTarget(review)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all flex-shrink-0 ${
                        review.reply
                          ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          : 'bg-primary/10 text-primary hover:bg-primary hover:text-white'
                      }`}
                    >
                      <HiOutlineReply className="w-4 h-4" />
                      {review.reply ? 'Edit Reply' : 'Reply'}
                    </button>
                  </div>

                  {/* Existing reply */}
                  {review.reply && (
                    <div className="mt-4 ml-16 bg-primary/5 border border-primary/10 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <HiOutlineChatAlt2 className="w-4 h-4 text-primary" />
                        <span className="text-xs font-bold text-primary">Your Reply</span>
                        {review.repliedAt && (
                          <span className="text-xs text-gray-400">
                            {format(new Date(review.repliedAt), 'MMM dd')}
                          </span>
                        )}
                      </div>
                      <p className="text-gray-700 text-sm">{review.reply}</p>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Reply Modal */}
      <AnimatePresence>
        {replyTarget && (
          <ReplyModal review={replyTarget} onClose={() => setReplyTarget(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
