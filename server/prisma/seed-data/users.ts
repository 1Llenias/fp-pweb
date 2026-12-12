// Akun UNTUK DEVELOPMENT / DEMO saja. Jangan dipakai di lingkungan sungguhan.
export interface UserSeed {
  name: string;
  email: string;
  password: string;
  role: 'ADMIN' | 'USER';
  trustScore: number;
}

export const usersSeed: UserSeed[] = [
  {
    name: 'Admin Laboratorium',
    email: 'admin@iotlab.test',
    password: 'Admin123!',
    role: 'ADMIN',
    trustScore: 100,
  },
  {
    name: 'Mahasiswa Satu',
    email: 'mahasiswa1@iotlab.test',
    password: 'User123!',
    role: 'USER',
    trustScore: 100,
  },
  {
    name: 'Mahasiswa Dua',
    email: 'mahasiswa2@iotlab.test',
    password: 'User123!',
    role: 'USER',
    trustScore: 60,
  },
];