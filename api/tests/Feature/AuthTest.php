<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_can_register_and_receives_a_token(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Juan dela Cruz',
            'email' => 'juan@example.com',
            'mobile' => '09171234567',
            'password' => 'secret-pass',
            'password_confirmation' => 'secret-pass',
        ]);

        $response->assertCreated()
            ->assertJsonPath('user.role', 'customer')
            ->assertJsonStructure(['token', 'user' => ['id', 'name', 'email']]);
    }

    public function test_registration_rejects_a_non_philippine_mobile_number(): void
    {
        $this->postJson('/api/v1/auth/register', [
            'name' => 'Juan',
            'email' => 'juan@example.com',
            'mobile' => '12345',
            'password' => 'secret-pass',
            'password_confirmation' => 'secret-pass',
        ])->assertUnprocessable()->assertJsonValidationErrors('mobile');
    }

    public function test_user_can_log_in_with_mobile_number(): void
    {
        User::factory()->create(['mobile' => '09179998888']);

        $this->postJson('/api/v1/auth/login', ['login' => '09179998888', 'password' => 'password'])
            ->assertOk()
            ->assertJsonStructure(['token']);
    }

    public function test_wrong_password_is_rejected(): void
    {
        $user = User::factory()->create();

        $this->postJson('/api/v1/auth/login', ['login' => $user->email, 'password' => 'nope'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('login');
    }

    public function test_suspended_user_cannot_use_the_api(): void
    {
        $user = User::factory()->create(['suspended_at' => now()]);

        $this->actingAs($user)->getJson('/api/v1/me')->assertForbidden();
    }
}
