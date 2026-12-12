<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SiPustakaApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_login_and_logout_issue_and_revoke_bearer_tokens(): void
    {
        $registration = $this->postJson('/api/register', [
            'name' => 'Anggota',
            'email' => 'anggota@example.test',
            'password' => 'password-123',
            'password_confirmation' => 'password-123',
            'role' => 'admin',
        ])->assertCreated();
        $registration->assertJsonPath('data.user.role', 'user');

        $token = $registration->json('data.token');
        $this->withToken($token)
            ->postJson('/api/logout')
            ->assertOk();
        $this->withToken($token)
            ->getJson('/api/loans')
            ->assertUnauthorized();

        $login = $this->postJson('/api/login', [
            'email' => 'anggota@example.test',
            'password' => 'password-123',
        ])->assertOk();

        $this->assertNotEmpty($login->json('data.token'));
        $this->postJson('/api/login', [
            'email' => 'anggota@example.test',
            'password' => 'wrong-password',
        ])->assertUnprocessable();
    }

    public function test_books_are_public_to_read_and_protected_to_write_with_validation(): void
    {
        $user = User::factory()->create();

        $this->getJson('/api/books')->assertOk()->assertJsonCount(0, 'data');
        $this->postJson('/api/books', [])->assertUnauthorized();

        $this->actingAsApiUser($user)
            ->postJson('/api/books', [
                'judul' => 'Pemrograman Laravel',
                'penulis' => 'Penulis',
                'penerbit' => 'Penerbit',
                'tahun_terbit' => '2025',
                'stok' => 'banyak',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['stok']);
        $this->postJson('/api/books', [])->assertUnprocessable()
            ->assertJsonValidationErrors(['judul', 'penulis', 'penerbit', 'tahun_terbit', 'stok']);

        $response = $this->postJson('/api/books', [
            'judul' => 'Pemrograman Laravel',
            'penulis' => 'Penulis',
            'penerbit' => 'Penerbit',
            'tahun_terbit' => 2025,
            'stok' => 4,
        ])->assertCreated();

        $this->getJson('/api/books/'.$response->json('data.id'))
            ->assertOk()
            ->assertJsonPath('data.judul', 'Pemrograman Laravel');

        $this->putJson('/api/books/'.$response->json('data.id'), [
            'judul' => 'Laravel API',
            'penulis' => 'Penulis',
            'penerbit' => 'Penerbit',
            'tahun_terbit' => 2025,
            'stok' => 5,
        ])->assertOk()
            ->assertJsonPath('data.judul', 'Laravel API');

        $this->deleteJson('/api/books/'.$response->json('data.id'))->assertOk();
    }

    public function test_book_cover_is_private_replaceable_and_validated(): void
    {
        Storage::fake('private');
        $user = User::factory()->create();
        $this->actingAsApiUser($user);

        $details = [
            'judul' => 'Buku Sampul',
            'penulis' => 'Penulis',
            'penerbit' => 'Penerbit',
            'tahun_terbit' => 2025,
            'stok' => 2,
        ];

        $this->withHeader('Accept', 'application/json')
            ->post('/api/books', [...$details, 'cover' => $this->pngUpload('cover.png')])
            ->assertCreated();
        $book = \Modules\Buku\Models\Book::query()->firstOrFail();
        $oldCoverPath = $book->cover_path;
        Storage::disk('private')->assertExists($oldCoverPath);
        $this->get('/api/books/'.$book->id.'/cover')->assertOk();

        $this->post('/api/books', [...$details, 'cover' => UploadedFile::fake()->createWithContent(
            'large.png',
            $this->pngContent().str_repeat('x', 2 * 1024 * 1024),
        )])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('cover');

        $this->post('/api/books', [...$details, 'cover' => UploadedFile::fake()->create('cover.pdf', 10, 'application/pdf')])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('cover');

        $this->post('/api/books/'.$book->id, [
            ...$details,
            '_method' => 'PUT',
            'cover' => $this->pngUpload('replacement.png'),
        ])->assertOk();

        $book->refresh();
        $this->assertNotSame($oldCoverPath, $book->cover_path);
        Storage::disk('private')->assertMissing($oldCoverPath);
        Storage::disk('private')->assertExists($book->cover_path);

        $this->deleteJson('/api/books/'.$book->id)->assertOk();
        Storage::disk('private')->assertMissing($book->cover_path);
    }

    public function test_loans_require_authentication_and_only_the_owner_can_change_or_delete_them(): void
    {
        $this->getJson('/api/loans')->assertUnauthorized();

        $owner = User::factory()->create();
        $otherUser = User::factory()->create();
        $this->actingAsApiUser($owner);

        $book = \Modules\Buku\Models\Book::query()->create([
            'judul' => 'Buku Loan',
            'penulis' => 'Penulis',
            'penerbit' => 'Penerbit',
            'tahun_terbit' => 2025,
            'stok' => 1,
        ]);

        $this->postJson('/api/loans', [
            'book_id' => 999,
            'tanggal_pinjam' => '2025-01-01',
            'status' => 'Status salah',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['book_id', 'status']);

        $loan = $this->postJson('/api/loans', [
            'book_id' => $book->id,
            'tanggal_pinjam' => '2025-01-01',
            'status' => 'Dipinjam',
            'user_id' => $otherUser->id,
        ])->assertCreated();

        $loanId = $loan->json('data.id');
        $this->assertSame($owner->id, $loan->json('data.user_id'));

        $this->actingAsApiUser($otherUser);
        $this->putJson('/api/loans/'.$loanId, [
            'book_id' => $book->id,
            'tanggal_pinjam' => '2025-01-01',
            'status' => 'Dikembalikan',
        ])->assertForbidden();
        $this->deleteJson('/api/loans/'.$loanId)->assertForbidden();

        $this->actingAsApiUser($owner);
        $this->putJson('/api/loans/'.$loanId, [
            'book_id' => $book->id,
            'tanggal_pinjam' => '2025-01-01',
            'status' => 'Dikembalikan',
        ])->assertOk();
        $this->deleteJson('/api/loans/'.$loanId)->assertOk();
    }

    private function actingAsApiUser(User $user): static
    {
        $plainTextToken = bin2hex(random_bytes(32));
        $user->apiTokens()->create([
            'name' => 'test-token',
            'token_hash' => hash('sha256', $plainTextToken),
        ]);

        return $this->withToken($plainTextToken);
    }

    private function pngUpload(string $name): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($name, $this->pngContent());
    }

    private function pngContent(): string
    {
        return base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/r18AAAAASUVORK5CYII=');
    }
}
