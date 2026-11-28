<?php

namespace App\Console\Commands;

use App\Models\AdminUser;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;

class ProvisionAdminCommand extends Command
{
    protected $signature = 'admin:provision
                            {--name= : Administrator display name}
                            {--email= : Administrator email}
                            {--username= : Optional username}
                            {--role=superadmin : Role (admin or superadmin)}';

    protected $description = 'Securely provision or update a store administrator account in MySQL';

    public function handle(): int
    {
        $name = (string) ($this->option('name') ?: $this->ask('Administrator full name', 'Store Administrator'));
        $email = strtolower(trim((string) ($this->option('email') ?: $this->ask('Administrator email'))));
        $username = $this->option('username') ?: $this->ask('Optional username (leave blank to skip)', '');
        $role = (string) $this->option('role');

        if (! in_array($role, ['admin', 'superadmin'], true)) {
            $this->error('Role must be either "admin" or "superadmin".');
            return self::FAILURE;
        }

        $password = (string) $this->secret('Administrator password (min 10 characters)');
        $confirm = (string) $this->secret('Confirm password');

        if ($password !== $confirm) {
            $this->error('Passwords do not match.');
            return self::FAILURE;
        }

        $validator = Validator::make([
            'name' => $name,
            'email' => $email,
            'password' => $password,
        ], [
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'email:rfc', 'max:191'],
            'password' => ['required', 'string', 'min:10'],
        ]);

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $err) {
                $this->error($err);
            }
            return self::FAILURE;
        }

        $admin = AdminUser::firstOrNew(['email' => $email]);
        $admin->name = $name;
        $admin->username = trim((string) $username) !== '' ? strtolower(trim((string) $username)) : null;
        $admin->password = $password;
        $admin->role = $role;
        $admin->is_active = true;
        $admin->save();

        $this->info("Administrator provisioned: {$admin->email} ({$admin->role})");

        return self::SUCCESS;
    }
}
