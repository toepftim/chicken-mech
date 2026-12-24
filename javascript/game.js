class GameController{
    constructor(worldCanvas, wiresCanvas, driverCanvas, driverBoard, worldWrapper){
        console.log("game is starting");
        this.worldCanvas = worldCanvas;
        this.wiresCanvas = wiresCanvas;
        this.driverCanvas = driverCanvas;
        this.driverBoard = driverBoard;
        this.worldWrapper = worldWrapper;
        this.levelController = new LevelController(worldCanvas, "img/env-tiles.png", this);
        this.driver = new DriverChicken(this.levelController, this.driverCanvas, "img/chicken-button.png");
        this.wireController = new WiringManager(wiresCanvas, this.driver);
        this.mech = new MechController(worldCanvas, "img/mech-sprites.png", this.wireController);
        
        this.levelActive = false;
        this.driverBoard.classList.add("focus");
        this.levelButtonPressed = false;

        this.setup_listeners();

        window.setInterval(()=>this.tick(), 30)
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
            this.activate_board();
        });
    }

    activate_board(){
        if (this.levelActive){
            this.levelActive = false;
            this.worldWrapper.classList.add("unfocus");
            this.driverBoard.classList.add("focus");
            this.levelController.stop();
        }
    }

    activate_level(){
        if (!this.levelActive){
            this.levelActive = true;
            this.worldWrapper.classList.remove("unfocus");
            this.driverBoard.classList.remove("focus");
            this.levelController.start();
            let controls = this.wireController.get_trigger_commands();
            this.mech.set_controls(controls);
        }
    }

    win_level(){
        this.driverBoard.classList.add("half-focus");
        this.driver.win();
        this.mech.win();
    }

    load_level(label){
        let address = `levels/${label}.json`;
        
        fetch(address)
            .then(response => {
                if (!response.ok){
                    console.error("level not found!", address);
                }else{
                    response.text().then(raw_level =>{
                        let level_data = JSON.parse(raw_level);
                        this.levelController.load_level(level_data.level, this.mech);
                        this.wireController.set_triggers_and_commands(level_data.wiring);
                        //this.wireController.start();
                    })
                }
            });
    }

    tick(){
        if (this.levelActive){
            this.levelController.tick();
        }
        this.wireController.draw();
        this.driver.draw();
    }
}