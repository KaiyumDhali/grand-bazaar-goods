<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $adminPassword = config('shop.admin.password');

        // Never ship a guessable admin password to production.
        if (app()->isProduction() && (empty($adminPassword) || $adminPassword === 'password')) {
            $this->command?->error('Set a strong ADMIN_PASSWORD in .env before seeding in production.');

            return;
        }

        $admin = User::firstOrNew(['email' => strtolower((string) config('shop.admin.email'))]);
        $admin->name = (string) config('shop.admin.name');
        $admin->role = User::ROLE_ADMIN;
        if (! $admin->exists) {
            $admin->password = $adminPassword ?: 'password';
        }
        $admin->save();

        // A demo customer for local development only.
        if (! app()->isProduction()) {
            $customer = User::firstOrNew(['email' => 'customer@shopio.bd']);
            if (! $customer->exists) {
                $customer->name = 'Demo Customer';
                $customer->phone = '01700000000';
                $customer->password = 'password';
                $customer->save();
            }
        }
    }
}
