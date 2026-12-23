const app = express();

app.use(express.json({ limit: '10gb' }));
app.use(express.urlencoded({ limit: '10gb', extended: true }));

// app.use(json({ limit: "10gb" }));
app.use(cors({
    origin: "*",
    methods: ["POST", "GET"],
}));

app.use(
    fileUpload({
        useTempFiles: true,
        tempFileDir: "/tmp/",
        createParentPath: true,
         limits: { fileSize: 10 * 1024 * 1024 * 1024 } 
    })
);
app.use(express.static("public"));

app.use("/", routes);
app.all("*", () => { throw new NotFoundError(); });


app.use(errorHandler);

const loadAllSchemas = async () => {
    return [Item, moduleSchema]
}
(async () => {
    try {
        await mongoose.connect(`${DB_CONNECTION_STRING}`, { dbName: DB_NAME }).then(async () => {
            await loadAllSchemas();
        });
    } catch (err) {
    } finally {
        app.listen(PORT, "0.0.0.0", () => console.log(`🚀 Server Started at PORT: ${PORT}`));

    }
})();