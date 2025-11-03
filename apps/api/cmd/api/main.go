package main

import (
	"database/sql"
	"fmt"
	"log"

	"github.com/gin-gonic/gin"
	_ "github.com/lib/pq"
	"go.uber.org/zap"

	"github.com/yourusername/rec/apps/api/internal/auth"
	"github.com/yourusername/rec/apps/api/internal/config"
	"github.com/yourusername/rec/apps/api/internal/handlers"
	"github.com/yourusername/rec/apps/api/internal/middleware"
)

func main() {
	// Load configuration
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("Failed to load config: %v", err)
	}

	// Initialize logger
	var logger *zap.Logger
	if cfg.App.Env == "production" {
		logger, err = zap.NewProduction()
	} else {
		logger, err = zap.NewDevelopment()
	}
	if err != nil {
		log.Fatalf("Failed to initialize logger: %v", err)
	}
	defer logger.Sync()

	// Connect to database
	db, err := sql.Open("postgres", cfg.DB.DSN)
	if err != nil {
		logger.Fatal("Failed to connect to database", zap.Error(err))
	}
	defer db.Close()

	// Test database connection
	if err := db.Ping(); err != nil {
		logger.Fatal("Failed to ping database", zap.Error(err))
	}

	logger.Info("Database connection established")

	// Initialize JWT service
	jwtService := auth.NewJWTService(
		cfg.JWT.AccessSecret,
		cfg.JWT.RefreshSecret,
		cfg.JWT.AccessTTL(),
		cfg.JWT.RefreshTTL(),
	)

	// Set Gin mode
	if cfg.App.Env == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	// Initialize Gin router
	r := gin.New()
	r.Use(gin.Recovery())

	// Setup CORS
	allowedOrigins := []string{cfg.App.BaseURL}
	if cfg.App.Env == "development" {
		allowedOrigins = append(allowedOrigins, "http://localhost:5173", "http://localhost:3000")
	}
	r.Use(middleware.SetupCORS(allowedOrigins))

	// Setup request logging
	r.Use(middleware.Logger(logger))

	// Health check endpoint
	r.GET("/healthz", func(c *gin.Context) {
		// Check database connection
		if err := db.Ping(); err != nil {
			c.JSON(500, gin.H{
				"status": "unhealthy",
				"database": "disconnected",
			})
			return
		}

		c.JSON(200, gin.H{
			"status": "healthy",
			"database": "connected",
		})
	})

	// API v1 routes
	v1 := r.Group("/api/v1")
	{
		// Public auth routes
		authHandler := handlers.NewAuthHandler(db, jwtService, logger)
		auth := v1.Group("/auth")
		{
			auth.POST("/register", authHandler.Register)
			auth.POST("/login", authHandler.Login)
			auth.POST("/refresh", authHandler.Refresh)
			auth.POST("/logout", authHandler.Logout)
		}

		// Public program browsing (no auth required)
		programHandler := handlers.NewProgramHandler(db, logger)
		publicOrg := v1.Group("/orgs/:orgSlug")
		publicOrg.Use(middleware.OrgMiddleware(db))
		{
			publicOrg.GET("/programs", programHandler.List)
			publicOrg.GET("/programs/:id", programHandler.Get)
		}

		// Public events (no auth required)
		portalEventsHandler := handlers.NewPortalEventsHandler(db)
		v1.GET("/portal/events", portalEventsHandler.ListPublicEvents)


		// Protected routes
		protected := v1.Group("")
		protected.Use(middleware.AuthMiddleware(jwtService))
		{
			// User auth state
			protected.GET("/auth/me", authHandler.GetMe)
			// User profile
			protected.GET("/me", authHandler.GetProfile)
			// User account management
			protected.GET("/account", authHandler.GetAccount)
			protected.PATCH("/account", authHandler.UpdateAccount)
			protected.POST("/account/change-password", authHandler.ChangePassword)

			// Reservations (facility bookings)
			reservationsHandler := handlers.NewReservationsHandler(db)
			protected.POST("/reservations", reservationsHandler.CreateReservation)

			// Organization-scoped routes
			orgRoutes := protected.Group("/orgs/:orgSlug")
			orgRoutes.Use(middleware.OrgMiddleware(db))
			{
				// Programs (write operations only - read is public)
				programs := orgRoutes.Group("/programs")
				{
					programs.POST("", middleware.RequireRole("ADMIN", "STAFF"), programHandler.Create)
					programs.PATCH("/:id", middleware.RequireRole("ADMIN", "STAFF"), programHandler.Update)
					programs.DELETE("/:id", middleware.RequireRole("ADMIN"), programHandler.Delete)
				}

				// Participants
				participantHandler := handlers.NewParticipantHandler(db, logger)
				participants := orgRoutes.Group("/participants")
				{
					participants.GET("", participantHandler.List)
					participants.POST("", participantHandler.Create)
					participants.GET("/:id", participantHandler.Get)
					participants.PATCH("/:id", participantHandler.Update)
					participants.DELETE("/:id", participantHandler.Delete)
				}

				// Registrations
				registrationHandler := handlers.NewRegistrationHandler(db, logger)
				registrations := orgRoutes.Group("/registrations")
				{
					registrations.GET("", registrationHandler.List)
					registrations.POST("", registrationHandler.Create)
					registrations.GET("/:id", registrationHandler.Get)
					registrations.PATCH("/:id", registrationHandler.Update)
					registrations.DELETE("/:id", middleware.RequireRole("ADMIN", "STAFF"), registrationHandler.Cancel)
				}

				// Facilities
				facilityHandler := handlers.NewFacilityHandler(db, logger)
				facilities := orgRoutes.Group("/facilities")
				{
					facilities.GET("", facilityHandler.List)
					facilities.POST("", middleware.RequireRole("ADMIN", "STAFF"), facilityHandler.Create)
					facilities.GET("/:id", facilityHandler.Get)
					facilities.PATCH("/:id", middleware.RequireRole("ADMIN", "STAFF"), facilityHandler.Update)
					facilities.DELETE("/:id", middleware.RequireRole("ADMIN"), facilityHandler.Delete)
				}

				// Bookings
				bookingHandler := handlers.NewBookingHandler(db, logger)
				bookings := orgRoutes.Group("/bookings")
				{
					bookings.GET("", bookingHandler.List)
					bookings.POST("", middleware.RequireRole("ADMIN", "STAFF"), bookingHandler.Create)
					bookings.GET("/:id", bookingHandler.Get)
					bookings.PATCH("/:id", middleware.RequireRole("ADMIN", "STAFF"), bookingHandler.Update)
					bookings.DELETE("/:id", middleware.RequireRole("ADMIN", "STAFF"), bookingHandler.Cancel)
				}

				// Family & Children
				familyHandler := handlers.NewFamilyHandler(db, logger)
				family := orgRoutes.Group("/family")
				{
					family.GET("/household", familyHandler.GetMyHousehold)
					family.POST("/household", familyHandler.CreateHousehold)
					family.GET("/children", familyHandler.ListChildren)
					family.POST("/children", familyHandler.CreateChild)
					family.GET("/children/:childID", familyHandler.GetChild)
					family.PATCH("/children/:childID", familyHandler.UpdateChild)
					family.DELETE("/children/:childID", familyHandler.DeleteChild)
				}

				// Portal (public-facing authenticated routes)
				portalHandler := handlers.NewPortalHandler(db, logger)
				portal := orgRoutes.Group("/portal")
				{
					portal.GET("/summary", portalHandler.GetSummary)
					portal.GET("/programs", portalHandler.ListPrograms)
					portal.GET("/events", portalHandler.ListEvents)
					portal.GET("/facilities", portalHandler.ListFacilities)
					portal.POST("/events/:eventID/rsvp", portalHandler.CreateEventRSVP)
					portal.POST("/reservations", portalHandler.CreateReservation)
				}
			}
		}

		// Superadmin routes
		admin := v1.Group("/admin")
		admin.Use(middleware.AuthMiddleware(jwtService))
		admin.Use(middleware.RequireSuperAdmin())
		{
			orgHandler := handlers.NewOrgHandler(db, logger)
			admin.POST("/orgs", orgHandler.Create)
			admin.GET("/orgs", orgHandler.List)

			// Admin events management
			adminEventsHandler := handlers.NewAdminEventsHandler(db)
			events := admin.Group("/events")
			{
				events.GET("", adminEventsHandler.ListEvents)
				events.POST("", adminEventsHandler.CreateEvent)
				events.GET("/:id", adminEventsHandler.GetEvent)
				events.PATCH("/:id", adminEventsHandler.UpdateEvent)
				events.DELETE("/:id", adminEventsHandler.DeleteEvent)
				events.POST("/:id/publish", adminEventsHandler.PublishEvent)
				events.POST("/:id/unpublish", adminEventsHandler.UnpublishEvent)
			}

			// Admin facilities management
			adminFacilitiesHandler := handlers.NewAdminFacilitiesHandler(db)
			facilities := admin.Group("/facilities")
			{
				facilities.GET("", adminFacilitiesHandler.ListFacilities)
				facilities.POST("", adminFacilitiesHandler.CreateFacility)
				facilities.GET("/:id", adminFacilitiesHandler.GetFacility)
				facilities.PATCH("/:id", adminFacilitiesHandler.UpdateFacility)
				facilities.DELETE("/:id", adminFacilitiesHandler.DeleteFacility)
				facilities.POST("/:id/activate", adminFacilitiesHandler.ActivateFacility)
				facilities.POST("/:id/deactivate", adminFacilitiesHandler.DeactivateFacility)
				facilities.POST("/:id/duplicate", adminFacilitiesHandler.DuplicateFacility)

				// Blackouts
				facilities.GET("/:id/blackouts", adminFacilitiesHandler.ListBlackouts)
				facilities.POST("/:id/blackouts", adminFacilitiesHandler.CreateBlackout)
				facilities.DELETE("/:id/blackouts/:blkId", adminFacilitiesHandler.DeleteBlackout)
			}
		}
	}

	// Start server
	addr := fmt.Sprintf(":%s", cfg.App.Port)
	logger.Info("Starting server", zap.String("address", addr), zap.String("environment", cfg.App.Env))

	if err := r.Run(addr); err != nil {
		logger.Fatal("Failed to start server", zap.Error(err))
	}
}
