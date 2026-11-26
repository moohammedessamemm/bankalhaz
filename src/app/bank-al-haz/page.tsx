import type { Metadata } from 'next';
import { BankLobby } from '@/components/BankLobby';

export const metadata: Metadata = {
  title: 'Bank Al-Haz | Play Online with Friends',
  description: 'Create a Bank Al-Haz room or join your friends by invite link.',
};

export default function BankAlHazPage() {
  return <BankLobby />;
}
