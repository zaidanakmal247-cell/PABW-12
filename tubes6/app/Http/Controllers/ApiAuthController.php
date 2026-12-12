<?php

namespace App\Http\Controllers;

use App\Http\Requests\ApiLoginRequest;
use App\Http\Requests\ApiRegisterRequest;
use App\Models\ApiToken;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class ApiAuthController extends Controller
{
    public function register(ApiRegisterRequest $request): JsonResponse
    {
        $user = User::create([
            ...$request->safe()->only(['name', 'email', 'password']),
            'role' => 'user',
        ]);

        return response()->json([
            'message' => 'Registrasi berhasil.',
            'data' => ['user' => $user, 'token' => $this->createToken($user)],
        ], 201);
    }

    public function login(ApiLoginRequest $request): JsonResponse
    {
        $user = User::query()->where('email', $request->validated('email'))->first();

        if (! $user || ! Hash::check($request->validated('password'), $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Email atau password salah.'],
            ]);
        }

        return response()->json([
            'message' => 'Login berhasil.',
            'data' => ['user' => $user, 'token' => $this->createToken($user)],
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->attributes->get('api_token')->delete();

        return response()->json(['message' => 'Logout berhasil.']);
    }

    private function createToken(User $user): string
    {
        $plainTextToken = bin2hex(random_bytes(32));
        ApiToken::create([
            'user_id' => $user->id,
            'name' => 'api-token',
            'token_hash' => hash('sha256', $plainTextToken),
        ]);

        return $plainTextToken;
    }
}
