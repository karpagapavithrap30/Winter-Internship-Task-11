const request = require("supertest");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../src/models/User");
const Task = require("../src/models/Task");
const app = require("../app");

jest.mock("../src/models/User");
jest.mock("../src/models/Task");

function createAuthToken(role = "Member") {
    return jwt.sign(
        { id: "user-1", role },
        process.env.JWT_SECRET
    );
}

function mockAuthenticatedUser(role = "Member") {
    User.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue({
            _id: "user-1",
            role,
            isActive: true
        })
    });
}

describe("PulseWorks API Testing", () => {

    beforeEach(() => {
        jest.clearAllMocks();
        process.env.JWT_SECRET = "test-secret";
    });

    // REGISTER API
    describe("Register API", () => {

        test("should register a valid user (201)", async () => {
            User.findOne.mockResolvedValue(null);

            User.create.mockImplementation(async (user) => ({
                ...user,
                _id: "user-1",
                role: "Member"
            }));

            const response = await request(app)
                .post("/api/auth/register")
                .send({
                    name: "Test User",
                    email: "test@example.com",
                    password: "password123"
                });

            expect(response.status).toBe(201);
            expect(response.body.message).toBe("Registration successful");
            expect(response.body.user.email).toBe("test@example.com");
        });

        test("should reject invalid registration data (400)", async () => {
            const response = await request(app)
                .post("/api/auth/register")
                .send({
                    name: "A",
                    email: "wrong-email",
                    password: "123"
                });

            expect(response.status).toBe(400);
            expect(response.body.message).toBe("Validation failed");
        });

        test("should reject an existing email (409)", async () => {
            User.findOne.mockResolvedValue({
                _id: "existing-user"
            });

            const response = await request(app)
                .post("/api/auth/register")
                .send({
                    name: "Test User",
                    email: "test@example.com",
                    password: "password123"
                });

            expect(response.status).toBe(409);
            expect(response.body.message).toBe("Email already registered");
        });
    });

    // LOGIN API
    describe("Login API", () => {

        test("should login with valid credentials (200)", async () => {
            const hashedPassword = await bcrypt.hash("password123", 4);

            User.findOne.mockResolvedValue({
                _id: "user-1",
                name: "Test User",
                email: "test@example.com",
                password: hashedPassword,
                role: "Member",
                isActive: true
            });

            const response = await request(app)
                .post("/api/auth/login")
                .send({
                    email: "test@example.com",
                    password: "password123"
                });

            expect(response.status).toBe(200);
            expect(response.body.user.email).toBe("test@example.com");
            expect(response.headers["set-cookie"][0]).toContain("HttpOnly");
        });

        test("should reject invalid credentials (401)", async () => {
            User.findOne.mockResolvedValue(null);

            const response = await request(app)
                .post("/api/auth/login")
                .send({
                    email: "test@example.com",
                    password: "wrongpassword"
                });

            expect(response.status).toBe(401);
            expect(response.body.message).toBe("Invalid email or password");
        });

        test("should reject invalid login data (400)", async () => {
            const response = await request(app)
                .post("/api/auth/login")
                .send({
                    email: "wrong-email",
                    password: ""
                });

            expect(response.status).toBe(400);
            expect(response.body.message).toBe("Validation failed");
        });
    });

    // DASHBOARD API
    describe("Dashboard API", () => {

        test("should return tasks for logged-in user (200)", async () => {
            const token = createAuthToken();
            mockAuthenticatedUser();

            const query = {
                populate: jest.fn().mockReturnThis()
            };

            query.populate.mockReturnValueOnce(query).mockResolvedValue([
                {
                    _id: "task-1",
                    title: "Test Task",
                    status: "Pending"
                }
            ]);

            Task.find.mockReturnValue(query);

            const response = await request(app)
                .get("/api/tasks")
                .set("Cookie", `token=${token}`);

            expect(response.status).toBe(200);
            expect(response.body.tasks).toHaveLength(1);
        });

        test("should reject dashboard access without login (401)", async () => {
            const response = await request(app)
                .get("/api/tasks");

            expect(response.status).toBe(401);
            expect(response.body.message).toBe("Not authorized. Please login.");
        });

        test("should reject dashboard access with invalid token (401)", async () => {
            const response = await request(app)
                .get("/api/tasks")
                .set("Cookie", "token=invalid.jwt.token");

            expect(response.status).toBe(401);
            expect(response.body.message).toBe("Invalid or expired token");
        });

        test("should return 404 when a dashboard task is not found (404)", async () => {
            const token = createAuthToken();
            mockAuthenticatedUser();

            Task.findById.mockResolvedValue(null);

            const response = await request(app)
                .get("/api/tasks/nonexistent-id")
                .set("Cookie", `token=${token}`);

            expect(response.status).toBe(404);
            expect(response.body.message).toBe("Task not found");
        });
    });

    // ANALYTICS API
    // The frontend calculates analytics from dashboard task data.
    describe("Analytics API", () => {

        test("should return task data used for analytics (200)", async () => {
            const token = createAuthToken();
            mockAuthenticatedUser();

            const query = {
                populate: jest.fn().mockReturnThis()
            };

            query.populate.mockReturnValueOnce(query).mockResolvedValue([
                {
                    _id: "task-1",
                    status: "Pending"
                },
                {
                    _id: "task-2",
                    status: "In Progress"
                },
                {
                    _id: "task-3",
                    status: "Completed"
                }
            ]);

            Task.find.mockReturnValue(query);

            const response = await request(app)
                .get("/api/tasks")
                .set("Cookie", `token=${token}`);

            expect(response.status).toBe(200);
            expect(response.body.tasks).toHaveLength(3);
            expect(response.body.tasks).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({ status: "Pending" }),
                    expect.objectContaining({ status: "In Progress" }),
                    expect.objectContaining({ status: "Completed" })
                ])
            );
        });

        test("should reject analytics data access without login (401)", async () => {
            const response = await request(app)
                .get("/api/tasks");

            expect(response.status).toBe(401);
        });

        test("should return 404 for unknown analytics route (404)", async () => {
            const response = await request(app)
                .get("/api/analytics/unknown");

            expect(response.status).toBe(404);
        });
    });

});
