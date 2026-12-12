<?php

use Illuminate\Support\Facades\Route;
use Modules\Buku\Http\Controllers\BookController;

Route::get('/books', [BookController::class, 'index'])->name('books.index');
Route::get('/books/{book}/cover', [BookController::class, 'cover'])->name('books.cover');
Route::get('/books/{book}', [BookController::class, 'show'])->name('books.show');

Route::middleware('api.token')->group(function () {
    Route::post('/books', [BookController::class, 'store'])->name('books.store');
    Route::put('/books/{book}', [BookController::class, 'update'])->name('books.update');
    Route::patch('/books/{book}', [BookController::class, 'update'])->name('books.patch');
    Route::delete('/books/{book}', [BookController::class, 'destroy'])->name('books.destroy');
});
