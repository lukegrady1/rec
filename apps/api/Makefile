.PHONY: build run test migrate-up migrate-down migrate-create sqlc clean

build:
	go build -o bin/api cmd/api/main.go

run:
	go run cmd/api/main.go

test:
	go test -v -cover ./...

migrate-up:
	migrate -path ../../infrastructure/migrations -database "$(POSTGRES_DSN)" up

migrate-down:
	migrate -path ../../infrastructure/migrations -database "$(POSTGRES_DSN)" down 1

migrate-create:
	migrate create -ext sql -dir ../../infrastructure/migrations -seq $(name)

sqlc:
	sqlc generate

clean:
	rm -rf bin/
	go clean
