<?php

use Illuminate\Support\Facades\Route;
use Modules\Peminjaman\Http\Controllers\LoanController;

Route::middleware('api.token')->prefix('loans')->name('loans.')->group(function () {
    Route::get('/', [LoanController::class, 'index'])->name('index');
    Route::post('/', [LoanController::class, 'store'])->name('store');
    Route::get('/{loan}', [LoanController::class, 'show'])->name('show');
    Route::put('/{loan}', [LoanController::class, 'update'])->name('update');
    Route::patch('/{loan}', [LoanController::class, 'update'])->name('patch');
    Route::delete('/{loan}', [LoanController::class, 'destroy'])->name('destroy');
});
