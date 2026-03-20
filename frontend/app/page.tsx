import { redirect } from 'next/navigation';

// Root redirect — customers land on the map home
export default function RootPage() {
  redirect('/home');
}
