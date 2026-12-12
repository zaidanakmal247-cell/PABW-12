<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Modules\Kategori\Models\Kategori;
use Modules\Reservasi\Models\Reservasi;
use Tests\TestCase;

class ParkTrackApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_login_logout_and_public_category_listing(): void
    {
        $registered = $this->postJson('/api/register', [
            'name' => 'Pengguna API',
            'email' => 'api@example.test',
            'password' => 'password-123',
            'password_confirmation' => 'password-123',
            'role' => 'petugas',
        ])->assertCreated();

        $registered->assertJsonPath('data.user.role', 'user');
        $token = $registered->json('data.token');

        $this->getJson('/api/kategori')->assertOk();

        $this->withToken($token)
            ->postJson('/api/logout')
            ->assertOk();

        $this->withToken($token)
            ->getJson('/api/reservasi')
            ->assertUnauthorized();

        $login = $this->postJson('/api/login', [
            'email' => 'api@example.test',
            'password' => 'password-123',
        ])->assertOk();

        $this->assertNotEmpty($login->json('data.token'));
    }

    public function test_category_crud_is_available_with_petugas_and_validated(): void
    {
        $petugas = $this->petugas();
        $this->actingAsApiUser($petugas);

        $this->postJson('/api/kategori', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['nama_kategori']);

        $created = $this->postJson('/api/kategori', [
            'nama_kategori' => 'Mobil',
            'deskripsi' => 'Kategori kendaraan mobil',
        ])->assertCreated();

        $kategoriId = $created->json('data.id');
        $this->getJson('/api/kategori')->assertOk();
        $this->getJson('/api/kategori/'.$kategoriId)->assertOk();

        $this->putJson('/api/kategori/'.$kategoriId, [
            'nama_kategori' => 'Mobil Besar',
            'deskripsi' => 'Diperbarui',
        ])->assertOk();

        $this->deleteJson('/api/kategori/'.$kategoriId)->assertOk();
    }

    public function test_reservation_ownership_and_stnk_upload_are_enforced(): void
    {
        Storage::fake('local');

        $owner = User::factory()->create();
        $other = User::factory()->create();
        $petugas = $this->petugas();
        $kategori = Kategori::create([
            'nama_kategori' => 'Motor',
            'deskripsi' => 'Kategori motor',
        ]);

        $this->actingAsApiUser($owner);
        $this->postJson('/api/reservasi', [
            'kategori_id' => 999,
            'nama_pengguna' => '',
            'nomor_plat' => 'B 1',
            'tanggal_reservasi' => '2026-12-12',
            'durasi_jam' => 0,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['kategori_id', 'nama_pengguna', 'durasi_jam']);

        $created = $this->post('/api/reservasi', [
            'kategori_id' => $kategori->id,
            'nama_pengguna' => 'Pemilik Motor',
            'nomor_plat' => 'B 1234 XYZ',
            'tanggal_reservasi' => '2026-12-12',
            'durasi_jam' => 2,
            'file_stnk' => UploadedFile::fake()->createWithContent(
                'stnk.jpg',
                base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/r18AAAAASUVORK5CYII=')
            ),
        ])->assertCreated();

        $reservationId = $created->json('data.id');
        $reservation = Reservasi::findOrFail($reservationId);
        Storage::disk('local')->assertExists($reservation->file_stnk);

        $this->get('/api/reservasi/'.$reservationId.'/stnk')->assertOk();

        $this->actingAsApiUser($other);
        $this->putJson('/api/reservasi/'.$reservationId, [
            'kategori_id' => $kategori->id,
            'nama_pengguna' => 'Tidak Sah',
            'nomor_plat' => 'B 9999',
            'tanggal_reservasi' => '2026-12-12',
            'durasi_jam' => 2,
        ])->assertForbidden();
        $this->deleteJson('/api/reservasi/'.$reservationId)->assertForbidden();

        $this->actingAsApiUser($petugas);
        $this->putJson('/api/reservasi/'.$reservationId, [
            'status' => 'disetujui',
            'denda_nominal' => 50000,
            'denda_keterangan' => 'Reservasi melebihi waktu',
        ])->assertOk();

        $this->actingAsApiUser($owner);
        $this->deleteJson('/api/reservasi/'.$reservationId)->assertOk();
        Storage::disk('local')->assertMissing($reservation->file_stnk);
    }

    public function test_stnk_rejects_invalid_format_and_large_file(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $kategori = Kategori::create([
            'nama_kategori' => 'Sepeda',
            'deskripsi' => 'Kategori sepeda',
        ]);
        $this->actingAsApiUser($owner);

        $base = [
            'kategori_id' => $kategori->id,
            'nama_pengguna' => 'Pengguna',
            'nomor_plat' => 'B 456',
            'tanggal_reservasi' => '2026-12-12',
            'durasi_jam' => 1,
        ];

        $this->withHeader('Accept', 'application/json')
            ->post('/api/reservasi', [
                ...$base,
                'file_stnk' => UploadedFile::fake()->create('dokumen.txt', 100, 'text/plain'),
            ])->assertUnprocessable()
            ->assertJsonValidationErrors(['file_stnk']);

        $this->withHeader('Accept', 'application/json')
            ->post('/api/reservasi', [
                ...$base,
                'file_stnk' => UploadedFile::fake()->create('besar.jpg', 4097, 'image/jpeg'),
            ])->assertUnprocessable()
            ->assertJsonValidationErrors(['file_stnk']);
    }

    private function petugas(): User
    {
        $user = User::factory()->create();
        $user->forceFill(['role' => 'petugas'])->save();

        return $user;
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
}
