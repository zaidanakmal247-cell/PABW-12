<?php

use Illuminate\Support\Facades\Route;
use Modules\UserManagement\Http\Controllers\AuthApiController;

Route::post('/register', [AuthApiController::class, 'register'])->name('register');
Route::post('/login', [AuthApiController::class, 'login'])->name('login');
Route::get('/auth/me', [AuthApiController::class, 'me'])
    ->middleware('api.token')
    ->name('auth.me');
Route::post('/logout', [AuthApiController::class, 'logout'])
    ->middleware('api.token')
    ->name('logout');
