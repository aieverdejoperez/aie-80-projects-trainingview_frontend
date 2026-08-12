'use client';

import { useState } from 'react';
import { useCheckoutMutation } from '../api/queries/useCheckoutMutation';

const plans = [
  {
    id: 'athlete_basic',
    name: 'Basic Athlete',
    price: '€10',
    description: 'Perfect for beginners tracking their daily runs.',
    features: ['Basic Analytics', 'Community Access', 'Email Support'],
    recommended: false,
  },
  {
    id: 'athlete_premium',
    name: 'Premium Athlete',
    price: '€20',
    description: 'Advanced metrics and personalized insights.',
    features: ['Advanced Analytics', 'Training Plans', 'Priority Support', 'Video Analysis'],
    recommended: true,
  },
  {
    id: 'coach_pro',
    name: 'Coach Pro',
    price: '€50',
    description: 'For coaches managing multiple athletes.',
    features: ['Unlimited Athletes', 'Custom Branding', 'API Access', '24/7 Phone Support'],
    recommended: false,
  },
];

export const PricingTable = () => {
  const { mutateAsync: checkout, isPending } = useCheckoutMutation();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);

  const handleSubscribe = async (planId: string) => {
    try {
      setSelectedPlan(planId);
      const res = await checkout({
        planId,
        successUrl: `${window.location.origin}/dashboard?payment=success`,
        cancelUrl: `${window.location.origin}/pricing?payment=cancel`,
      });
      window.location.href = res.url;
    } catch (error) {
      console.error('Failed to start checkout', error);
      alert('Something went wrong. Please try again.');
    } finally {
      setSelectedPlan(null);
    }
  };

  return (
    <div className="py-16 bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
            Planes de Entrenamiento y Gestión
          </h2>
          <p className="mt-4 max-w-2xl text-xl text-gray-500 dark:text-gray-300 mx-auto">
            Elige el plan que mejor se adapte a tus objetivos deportivos o a tu equipo.
          </p>
        </div>

        <div className="mt-16 space-y-12 lg:space-y-0 lg:grid lg:grid-cols-3 lg:gap-x-8">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`relative p-8 bg-[color:var(--color-surface)] border rounded-2xl shadow-sm flex flex-col ${
                plan.recommended
                  ? 'border-indigo-500 ring-2 ring-indigo-500 transform scale-105 z-10'
                  : 'border-gray-200 dark:border-gray-700'
              }`}
            >
              {plan.recommended && (
                <div className="absolute top-0 transform -translate-y-1/2 left-1/2 -translate-x-1/2">
                  <span className="inline-flex rounded-full bg-indigo-500 px-4 py-1 text-sm font-semibold tracking-wider text-white uppercase">
                    Most Popular
                  </span>
                </div>
              )}

              <div className="flex-1">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">{plan.name}</h3>
                <p className="mt-4 flex items-baseline text-gray-900 dark:text-white">
                  <span className="text-5xl font-extrabold tracking-tight">{plan.price}</span>
                  <span className="ml-1 text-xl font-semibold text-gray-500 dark:text-gray-400">
                    /mes
                  </span>
                </p>
                <p className="mt-6 text-gray-500 dark:text-gray-300">{plan.description}</p>

                <ul role="list" className="mt-6 space-y-6">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex">
                      <svg
                        className="flex-shrink-0 w-6 h-6 text-indigo-500"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth="1.5"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M4.5 12.75l6 6 9-13.5"
                        />
                      </svg>
                      <span className="ml-3 text-gray-500 dark:text-gray-300">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => handleSubscribe(plan.id)}
                disabled={isPending && selectedPlan !== plan.id}
                className={`mt-8 block w-full py-3 px-6 border border-transparent rounded-md text-center font-medium ${
                  plan.recommended
                    ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                    : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-gray-700 dark:text-indigo-400 dark:hover:bg-gray-600'
                }`}
              >
                {isPending && selectedPlan === plan.id ? 'Cargando...' : 'Suscribirse'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
