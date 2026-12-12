<?php

namespace Modules\Buku\Http\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Modules\Buku\Http\Requests\SaveBookRequest;
use Modules\Buku\Models\Book;

class BookController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => Book::query()->latest()->get()]);
    }

    public function show(Book $book): JsonResponse
    {
        return response()->json(['data' => $book]);
    }

    public function cover(Book $book)
    {
        abort_if($book->cover_path === null, 404, 'Sampul buku tidak tersedia.');

        return Storage::disk('private')->response($book->cover_path);
    }

    public function store(SaveBookRequest $request): JsonResponse
    {
        $data = $request->validated();
        if ($request->hasFile('cover')) {
            $data['cover_path'] = $request->file('cover')->store('book-covers', 'private');
        }
        unset($data['cover']);

        $book = Book::create($data);

        return response()->json(['message' => 'Buku berhasil ditambahkan.', 'data' => $book], 201);
    }

    public function update(SaveBookRequest $request, Book $book): JsonResponse
    {
        $data = $request->validated();
        $oldCoverPath = $book->cover_path;
        if ($request->hasFile('cover')) {
            $data['cover_path'] = $request->file('cover')->store('book-covers', 'private');
        }
        unset($data['cover']);

        $book->update($data);

        if (isset($data['cover_path']) && $oldCoverPath !== null) {
            Storage::disk('private')->delete($oldCoverPath);
        }

        return response()->json(['message' => 'Buku berhasil diperbarui.', 'data' => $book->refresh()]);
    }

    public function destroy(Book $book): JsonResponse
    {
        $coverPath = $book->cover_path;
        $book->delete();

        if ($coverPath !== null) {
            Storage::disk('private')->delete($coverPath);
        }

        return response()->json(['message' => 'Buku berhasil dihapus.']);
    }
}
