<?php

use App\Http\Controllers\ApiAuthController;
use App\Http\Controllers\ApiKategoriController;
use App\Http\Controllers\ApiReservasiController;
use Illuminate\Support\Facades\Route;

Route::post('/register', [ApiAuthController::class, 'register'])->name('api.register');
Route::post('/login', [ApiAuthController::class, 'login'])->name('api.login');
Route::post('/logout', [ApiAuthController::class, 'logout'])
    ->middleware('api.token')
    ->name('api.logout');

Route::get('/kategori', [ApiKategoriController::class, 'index'])->name('api.kategori.index');
Route::get('/kategori/{kategori}', [ApiKategoriController::class, 'show'])->name('api.kategori.show');

Route::middleware('api.token')->group(function () {
    Route::post('/kategori', [ApiKategoriController::class, 'store'])->name('api.kategori.store');
    Route::put('/kategori/{kategori}', [ApiKategoriController::class, 'update'])->name('api.kategori.update');
    Route::patch('/kategori/{kategori}', [ApiKategoriController::class, 'update'])->name('api.kategori.patch');
    Route::delete('/kategori/{kategori}', [ApiKategoriController::class, 'destroy'])->name('api.kategori.destroy');

    Route::get('/reservasi', [ApiReservasiController::class, 'index'])->name('api.reservasi.index');
    Route::post('/reservasi', [ApiReservasiController::class, 'store'])->name('api.reservasi.store');
    Route::get('/reservasi/{reservasi}', [ApiReservasiController::class, 'show'])->name('api.reservasi.show');
    Route::put('/reservasi/{reservasi}', [ApiReservasiController::class, 'update'])->name('api.reservasi.update');
    Route::patch('/reservasi/{reservasi}', [ApiReservasiController::class, 'update'])->name('api.reservasi.patch');
    Route::delete('/reservasi/{reservasi}', [ApiReservasiController::class, 'destroy'])->name('api.reservasi.destroy');
    Route::get('/reservasi/{reservasi}/stnk', [ApiReservasiController::class, 'stnk'])->name('api.reservasi.stnk');
});
