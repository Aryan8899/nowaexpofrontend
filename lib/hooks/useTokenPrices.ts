import { useQuery } from '@tanstack/react-query';

import { getEnvValue } from 'configs/app/utils';

const ENABLED = getEnvValue('NEXT_PUBLIC_TOKEN_PRICE_ENABLED') === 'true';
const API_URL = getEnvValue('NEXT_PUBLIC_TOKEN_PRICE_API_URL');

// NUSC is treated as $1 (confirm this is correct)
const NUSC_ADDRESS = '0x41d882ac583a899986017eaa68611f16cd05b79c';

interface PairItem {
    baseAddress: string;
    lastPrice: string;
}

interface PairsResponse {
    success: boolean;
    data: Array<PairItem>;
}

export default function useTokenPrices() {
    const { data } = useQuery<Record<string, number>>({
        queryKey: ['token-prices'],
        enabled: ENABLED && Boolean(API_URL),
        refetchInterval: 30_000,
        staleTime: 30_000,
        queryFn: async () => {
            const res = await fetch(API_URL as string);

            if (!res.ok) {
                throw new Error('Failed to fetch token prices');
            }

            const json = (await res.json()) as PairsResponse;
            const prices: Record<string, number> = { [NUSC_ADDRESS]: 1 };

            (json.data || []).forEach((pair) => {
                const price = Number(pair.lastPrice);
                if (price > 0) {
                    prices[pair.baseAddress.toLowerCase()] = price;
                }
            });

            return prices;
        },
    });

    const getPrice = (address: string | null | undefined): string | null => {
        if (!ENABLED || !data || !address) {
            return null;
        }

        const price = data[address.toLowerCase()];
        return price === undefined ? null : String(price);
    };

    return { enabled: ENABLED, getPrice, prices: data };
}