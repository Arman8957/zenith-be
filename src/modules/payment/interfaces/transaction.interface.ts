import { TransactionType, TransactionStatus, PaymentProvider } from '@prisma/client';



export interface ITransaction {
  id: string;
  userId: string;
  subscriptionId: string | null;
  type: TransactionType;
  status: TransactionStatus;
  provider: PaymentProvider;
  amount: number;
  currency: string;
  productId: string;
  productName: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IVerificationResult {
  verified: boolean;
  subscription?: {
    startDate: Date;
    expiryDate: Date;
    autoRenewing: boolean;
    productId: string;
  };
  error?: string;
}






