import { useMutation } from '@tanstack/react-query';
import { getApiBaseUrl } from '@/shared/api';

interface CheckoutRequest {
  planId: string;
  successUrl: string;
  cancelUrl: string;
}

interface CheckoutResponse {
  url: string;
}

export const useCheckoutMutation = () => {
  return useMutation({
    mutationFn: async (data: CheckoutRequest) => {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${getApiBaseUrl()}/api/billing/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error('Failed to create checkout session');
      }

      return (await response.json()) as CheckoutResponse;
    }
  });
};
