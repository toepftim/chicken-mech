class GameController{
    constructor(worldCanvas, wiresCanvas){
        console.log("game is starting");
        this.worldCanvas = worldCanvas;
        this.wiresCanvas = wiresCanvas;
        this.levelController = new LevelController(worldCanvas, "img/env-tiles.png");
        this.mech = new MechController(worldCanvas, "img/mech-sprites.png");
        this.wireController = new WiringManager(wiresCanvas);
        
        this.levelActive = false;
        this.levelButtonPressed = false;

        this.setup_listeners();
    }

    setup_listeners(){
        this.worldCanvas.addEventListener("pointerdown", () => {
            this.activate_level();
        });
        window.addEventListener("keydown", (e)=>{
            if (e.key == " "){
                this.activate_level();
            }
        });

        this.wiresCanvas.addEventListener("pointerdown", () => {
            if (this.levelActive){
                this.levelActive = false;
                this.levelController.stop();
            }
        });
    }

    activate_level(){
        if (!this.levelActive){
            this.levelActive = true;
            this.levelController.start();
            let controls = this.wireController.get_trigger_commands();
            this.mech.set_controls(controls);
        }

    }

    load_level(label){
        let address = `javascript/${label}.js`;
        
        fetch("levels/sample.json")
            .then(response => {
                console.log("fetching")
                if (!response.ok){
                    console.error("level not found!");
                }else{
                    response.text().then(raw_level =>{
                        let level_data = JSON.parse(raw_level);
                        console.log("level name:",level_data.name);
                        this.levelController.load_level(level_data.level, this.mech);
                        this.wireController.set_triggers_and_commands(level_data.wiring);
                        this.wireController.start();
                    })
                }
            });

    }
}