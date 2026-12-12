<?php

namespace Modules\UserManagement\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\ApiToken;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Modules\UserManagement\Http\Requests\LoginApiRequest;
use Modules\UserManagement\Http\Requests\RegisterApiRequest;

class AuthApiController extends Controller
{
    public function register(RegisterApiRequest $request): JsonResponse
    {
        $user = User::create([
            ...$request->safe()->only(['name', 'email', 'password']),
            'role' => 'user',
        ]);
        $plainTextToken = $this->createToken($user);

        return response()->json([
            'message' => 'Registrasi berhasil.',
            'data' => ['user' => $user, 'token' => $plainTextToken],
        ], 201);
    }

    public function login(LoginApiRequest $request): JsonResponse
    {
        $user = User::query()->where('email', $request->validated('email'))->first();

        if ($user === null || ! Hash::check($request->validated('password'), $user->password)) {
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

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'data' => ['user' => $request->user()],
        ]);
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
