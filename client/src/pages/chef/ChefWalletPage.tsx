import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/useAuthStore';
import { getMyTransactions, requestWithdrawal } from '../../services/transactionApi';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { format } from 'date-fns';
import {
  HiOutlineCurrencyDollar, HiOutlineArrowUp, HiOutlineArrowDown,
  HiOutlineX, HiOutlineCash, HiOutlineClipboardList,
  HiOutlineExclamationCircle,
} from 'react-icons/hi';
import type { ITransaction } from '@shared/types';

const statusStyle: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  completed: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
};

function WithdrawModal({ balance, onClose }: { balance: number; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');
  const [bankAccount, setBankAccount] = useState('');

  const withdrawMutation = useMutation({
    mutationFn: () => requestWithdrawal({ amount: Number(amount), bankAccount }),
    onSuccess: () => {
      toast.success('Withdrawal request submitted!');
      queryClient.invalidateQueries({ queryKey: ['chef-transactions'] });
      onClose();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to submit request'),
  });

  const amountNum = Number(amount);
  const isValid = amountNum > 0 && amountNum <= balance && bankAccount.trim().length > 5;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-md"
      >
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-xl font-bold text-dark">Request Withdrawal</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
            <HiOutlineX className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="bg-primary/5 border border-primary/10 rounded-2xl p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
              <HiOutlineCurrencyDollar className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">Available Balance</p>
              <p className="text-2xl font-black text-dark">${balance.toFixed(2)}</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-dark mb-1.5">Amount to Withdraw</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-semibold">$</span>
              <input
                type="number"
                min="1"
                max={balance}
                step="0.01"
                value={amount}
                onChange={(e: { target: HTMLInputElement }) => setAmount(e.target.value)}
                className="w-full pl-8 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all bg-gray-50"
                placeholder="0.00"
              />
            </div>
            {amountNum > balance && (
              <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                <HiOutlineExclamationCircle className="w-3.5 h-3.5" />
                Amount exceeds available balance
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-dark mb-1.5">Bank Account / IBAN</label>
            <input
              type="text"
              value={bankAccount}
              onChange={(e: { target: HTMLInputElement }) => setBankAccount(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all bg-gray-50"
              placeholder="e.g. GB29 NWBK 6016 1331 9268 19"
            />
          </div>

          <div className="bg-yellow-50 border border-yellow-100 rounded-xl p-3 text-xs text-yellow-800 flex gap-2">
            <HiOutlineExclamationCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>Withdrawals are reviewed within 2–3 business days. Funds will be transferred to your bank account.</span>
          </div>

          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-600 font-semibold hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button
              onClick={() => withdrawMutation.mutate()}
              disabled={!isValid || withdrawMutation.isPending}
              className="flex-1 py-3 rounded-xl bg-primary text-white font-bold hover:bg-primary/90 transition-colors disabled:opacity-50 shadow-lg shadow-primary/20"
            >
              {withdrawMutation.isPending ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default function ChefWalletPage() {
  const { user } = useAuthStore();
  const [showWithdraw, setShowWithdraw] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['chef-transactions'],
    queryFn: getMyTransactions,
    enabled: !!user,
  });
  const transactions: ITransaction[] = data?.data || [];

  const totalCredits = transactions.filter(t => t.type === 'credit' && t.status === 'completed').reduce((s, t) => s + t.amount, 0);
  const totalDebits = transactions.filter(t => t.type === 'debit' && t.status === 'completed').reduce((s, t) => s + t.amount, 0);
  const pendingWithdrawals = transactions.filter(t => t.type === 'debit' && t.status === 'pending').reduce((s, t) => s + t.amount, 0);
  const balance = totalCredits - totalDebits;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-dark">Wallet</h1>
        <p className="text-gray-500 mt-1">Manage your earnings and withdrawals</p>
      </div>

      {/* Balance cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
        {/* Main balance */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="sm:col-span-1 bg-gradient-to-br from-primary to-orange-600 rounded-3xl p-6 text-white shadow-xl shadow-primary/30 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-8 translate-x-8" />
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-8 -translate-x-8" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <HiOutlineCurrencyDollar className="w-5 h-5 text-white/80" />
              <span className="text-white/80 text-sm font-medium">Available Balance</span>
            </div>
            <p className="text-4xl font-black mb-4">${balance.toFixed(2)}</p>
            <button
              onClick={() => setShowWithdraw(true)}
              disabled={balance <= 0}
              className="w-full bg-white text-primary py-2.5 rounded-xl font-bold text-sm hover:bg-white/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Withdraw Funds
            </button>
          </div>
        </motion.div>

        {/* Total earned */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
              <HiOutlineArrowDown className="w-5 h-5 text-green-600" />
            </div>
            <span className="text-sm font-medium text-gray-500">Total Earned</span>
          </div>
          <p className="text-3xl font-black text-dark">${totalCredits.toFixed(2)}</p>
          <p className="text-xs text-gray-400 mt-1">All time revenue</p>
        </motion.div>

        {/* Total withdrawn */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
              <HiOutlineArrowUp className="w-5 h-5 text-blue-600" />
            </div>
            <span className="text-sm font-medium text-gray-500">Total Withdrawn</span>
          </div>
          <p className="text-3xl font-black text-dark">${totalDebits.toFixed(2)}</p>
          {pendingWithdrawals > 0 && (
            <p className="text-xs text-yellow-600 mt-1 font-medium">${pendingWithdrawals.toFixed(2)} pending</p>
          )}
        </motion.div>
      </div>

      {/* Transaction history */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
        <div className="p-6 border-b border-gray-50 flex items-center gap-3">
          <HiOutlineClipboardList className="w-5 h-5 text-gray-400" />
          <h2 className="text-lg font-bold text-dark">Transaction History</h2>
          <span className="ml-auto text-sm text-gray-400">{transactions.length} transactions</span>
        </div>

        {isLoading && (
          <div className="p-6 space-y-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="flex items-center gap-4 animate-pulse">
                <div className="w-10 h-10 bg-gray-100 rounded-xl flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-100 rounded w-48" />
                  <div className="h-3 bg-gray-100 rounded w-28" />
                </div>
                <div className="h-5 bg-gray-100 rounded w-20" />
              </div>
            ))}
          </div>
        )}

        {!isLoading && transactions.length === 0 && (
          <div className="p-16 text-center">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <HiOutlineCash className="w-8 h-8 text-gray-300" />
            </div>
            <h3 className="text-lg font-bold text-dark mb-1">No transactions yet</h3>
            <p className="text-gray-500 text-sm">Your earnings will appear here.</p>
          </div>
        )}

        {!isLoading && transactions.length > 0 && (
          <div className="divide-y divide-gray-50">
            {transactions.map((tx, index) => (
              <motion.div
                key={tx._id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: index * 0.03 }}
                className="flex items-center gap-4 p-5 hover:bg-gray-50/50 transition-colors"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${tx.type === 'credit' ? 'bg-green-100' : 'bg-red-50'}`}>
                  {tx.type === 'credit'
                    ? <HiOutlineArrowDown className="w-5 h-5 text-green-600" />
                    : <HiOutlineArrowUp className="w-5 h-5 text-red-500" />
                  }
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-dark text-sm truncate">{tx.description}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{format(new Date(tx.createdAt), 'MMM dd, yyyy • h:mm a')}</p>
                </div>

                <div className="text-right flex-shrink-0">
                  <p className={`font-bold text-base ${tx.type === 'credit' ? 'text-green-600' : 'text-red-500'}`}>
                    {tx.type === 'credit' ? '+' : '-'}${tx.amount.toFixed(2)}
                  </p>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${statusStyle[tx.status]}`}>
                    {tx.status}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {showWithdraw && (
          <WithdrawModal balance={balance} onClose={() => setShowWithdraw(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}
