namespace userconfig {
    export const ARCADE_SCREEN_WIDTH = 320
    export const ARCADE_SCREEN_HEIGHT = 240
}

namespace SpriteKind {
    export const Platform = SpriteKind.create()
}

namespace Math {
    export function lerp(a: number, b: number, t: number) {
        return a + (b - a) * t
    }
}

namespace DonutEngine {
    export let DeltaTime = 0

    export let Donut: Sprite = null
    export let DonutImg: Sprite = null

    export let Lives = 0
    export let LifeCounter: Sprite[] = []

    export let MovementLocked = false
    export let InputLocked = false
    export let MoveInput = 0

    export let MaxSpeed = 200
    export let GroundAccel = 0.05
    export let GroundDecel = 0.05
    export let AirAccel = 0.05
    export let AirDecel = 0.05
    export let Skidding = false
    export let Direction = 1
    export let TargetDirection = 1

    export let RidingPlatform: Sprite = null

    export let Grounded = false

    export let JumpForce = 275
    export let Jumped = false
    export let FullJump = false
    export let CurrentJumpState = 0
    export let JumpBuffer = 0
    export let BufferTime = 0.1
    export let CoyoteTimer = 0
    export let CoyoteTime = 0.1
    export let ApexTime = 0.1
    export let ApexTimer = 0

    export let BaseGravity = 500
    export let GravityNormal = 1
    export let GravityFall = 1.7
    export let GravityApex = 0.2

    export let CameraSmooth = 0.08
    export let Lookahead = 15
    export let CameraDeadzone = 5 * 16
    export let CameraX = 0
    export let CameraY = 24 * 16
    export let TargetCameraY = 24 * 16
    export let CameraOffsetY = 0
    export let CameraShakeDuration = 0
    export let CameraShakeIntensity = 0
    export let CameraButtonLock = false
    export let CustomCameraOffsetX = 0
    export let CustomCameraOffsetY = 0

    export let Invincible = false
    export let Dead = false

    let SpawnBuffer = 64

    export let PlatformSpeed = 2
    export let PlatformDistance = 48

    export let CurrentStage = 1
    export let CurrentPart = 1
    export let SaveCurrentPart = false

    export let StageComplete = false

    export let CurrentSong: any = null

    let SpawnTileArray: SpawnTile[] = []
    let SpriteSpawnArray: SpriteSpawn[] = []
    
    let StageHandlerArray: StageHandler[] = []
    let EngineUpdateArray: EngineUpdate[] = []
    let CleanupHandlerArray: CleanupHandler[] = []

    let MusicHandlerArray: MusicHandler[] = []
    let MusicStopArray: MusicStop[] = []

    let StageClearHandlerArray: StageClearHandler[] = []

    let SoundHandlerArray: SoundHandler[] = []

    let EngineTiles: CoreTiles = null

    export function SetEngineTiles(Tiles: CoreTiles) {
        EngineTiles = Tiles
    }

    export function CreateDonut() {
        Donut = sprites.create(assets.image`Hitbox`, SpriteKind.Player)
        Donut.setFlag(SpriteFlag.Invisible, true)
        DonutImg = sprites.create(assets.image`Donut`, SpriteKind.Food)
        DonutImg.setFlag(SpriteFlag.Ghost, true)
        DonutImg.z = 1
    }

    export function InitializeEngine(StartStage: number = 1) {
        CreateDonut()

        Lives = 3
        LifeCounter = []

        for (let i = 0; i < Lives; i++) LifeCounter.push(sprites.create(assets.image`Life`))

        CurrentStage = StartStage
        UpdateStage(CurrentStage, CurrentPart)

        controller.A.onEvent(ControllerButtonEvent.Pressed, () => JumpPress())
        controller.A.onEvent(ControllerButtonEvent.Released, () => JumpRelease())

        controller.left.onEvent(ControllerButtonEvent.Pressed, () => { if (!InputLocked) MoveInput = -1 })
        controller.left.onEvent(ControllerButtonEvent.Released, () => { if (!InputLocked) MoveInput = controller.right.isPressed() ? 1 : 0 })

        controller.right.onEvent(ControllerButtonEvent.Pressed, () => { if (!InputLocked) MoveInput = 1 })
        controller.right.onEvent(ControllerButtonEvent.Released, () => { if (!InputLocked) MoveInput = controller.left.isPressed() ? -1 : 0 })
        
        game.onUpdate(function () {
            DeltaTime = control.eventContext().deltaTime

            for (let Platform of sprites.allOfKind(SpriteKind.Platform)) {
                sprites.setDataNumber(Platform, "PreviousX", Platform.x)
                sprites.setDataNumber(Platform, "PreviousY", Platform.y)

                Platform.x = sprites.readDataNumber(Platform, "StartX") + Math.sin(game.runtime() / 1000 * sprites.readDataNumber(Platform, "SpeedX")) * PlatformDistance
                Platform.y = sprites.readDataNumber(Platform, "StartY") + Math.sin(game.runtime() / 1000 * sprites.readDataNumber(Platform, "SpeedY")) * PlatformDistance
            }

            if (RidingPlatform != null) {
                Donut.x += RidingPlatform.x - sprites.readDataNumber(RidingPlatform, "PreviousX")
                Donut.y += RidingPlatform.y - sprites.readDataNumber(RidingPlatform, "PreviousY")
            }

            Grounded = Donut.isHittingTile(CollisionDirection.Bottom)
            RidingPlatform = null

            if (Donut.vy >= 0) {
                for (let Platform of sprites.allOfKind(SpriteKind.Platform)) {
                    if (Donut.right > Platform.left + 2 && Donut.left < Platform.right - 2 && Donut.bottom >= Platform.top - 4 && Donut.bottom <= Platform.top + 10) {
                        Grounded = true
                        RidingPlatform = Platform
                        Donut.bottom = Platform.top
                        Donut.vy = 0
                        break
                    }
                }
            }

            if (SemisolidCheck(Donut)) Grounded = true

            if (!MovementLocked) {
                Skidding = (MoveInput == 1 && Donut.vx < 0 || MoveInput == -1 && Donut.vx > 0)

                if (MoveInput == 1) {
                    Donut.vx = Math.lerp(Donut.vx, MaxSpeed, Grounded ? (!Skidding ? GroundAccel : GroundDecel) : (!Skidding ? AirAccel : AirDecel))
                    TargetDirection = 1
                }
                else if (MoveInput == -1) {
                    Donut.vx = Math.lerp(Donut.vx, -MaxSpeed, Grounded ? (!Skidding ? GroundAccel : GroundDecel) : (!Skidding ? AirAccel : AirDecel))
                    TargetDirection = -1
                }
                else {
                    Donut.vx = Math.lerp(Donut.vx, 0, Grounded ? GroundDecel : AirDecel)
                    if (Math.abs(Donut.vx) <= 15) Donut.vx = 0
                }

                CheckJumpState()
            }

            if (Grounded && Skidding && Math.abs(Donut.vx) > 15) {
                for (let i = 0; i < 4; i++) {
                    timer.background(function () {
                        music.play(music.createSoundEffect(WaveShape.Square, 1, 4024, 255, 0, 50, SoundExpressionEffect.None, InterpolationCurve.Linear), music.PlaybackMode.UntilDone)
                    })
                }
            }

            Direction = Math.lerp(Direction, TargetDirection, CameraSmooth)

            if (Grounded || Math.abs(Donut.y - TargetCameraY) > CameraDeadzone) TargetCameraY = Donut.y

            if (Lives > 0) CameraY = Math.lerp(CameraY, TargetCameraY, CameraSmooth)

            if (CameraShakeDuration > 0) {
                CameraShakeDuration -= DeltaTime
                CameraOffsetY = Math.sin(game.runtime() * 0.08) * CameraShakeIntensity
            } else {
                CameraOffsetY = 0
            }

            if (Lives > 0 && !CameraButtonLock) CameraX = Donut.x + Lookahead * Direction

            for (let Button of tiles.getTilesByType(EngineTiles.Button)) {
                if (CameraX > Button.x || CameraButtonLock) {
                    CameraButtonLock = true
                    CameraX = Button.x
                    Donut.setStayInScreen(true)
                }
            }

            scene.centerCameraAt(CameraX + CustomCameraOffsetX, CameraY + CameraOffsetY + CustomCameraOffsetY)

            if (Lives > 0) {
                if (StageComplete) {
                    for (let Button of tiles.getTilesByType(EngineTiles.ButtonPressed)) {
                        SetDonutAnimation(
                            (Math.sign(Donut.x - Button.x) == 1) ? assets.animation`WinRight` : assets.animation`WinLeft`,
                            (Math.sign(Donut.x - Button.x) == 1) ? "WinRight" : "WinLeft",
                            50,
                            false
                        )
                    }
                } else if (!Grounded) {
                    if (Donut.vy < 0) SetDonutAnimation(
                        (TargetDirection == 1) ? assets.animation`JumpRight` : assets.animation`JumpLeft`,
                        (TargetDirection == 1) ? "JumpRight" : "JumpLeft",
                        200
                    )
                    else SetDonutAnimation(
                        (TargetDirection == 1) ? assets.animation`FallRight` : assets.animation`FallLeft`,
                        (TargetDirection == 1) ? "FallRight" : "FallLeft",
                        200
                    )
                } else if (Math.abs(Donut.vx) > 15) SetDonutAnimation(
                    Skidding ? TargetDirection == 1 ? assets.animation`SkidRight` : assets.animation`SkidLeft` : TargetDirection == 1 ? assets.animation`RunRight` : assets.animation`RunLeft`,
                    Skidding ? TargetDirection == 1 ? "SkidRight" : "SkidLeft" : TargetDirection == 1 ? "RunRight" : "RunLeft",
                    50
                )
                else SetDonutAnimation(
                    (TargetDirection == 1) ? assets.animation`IdleRight` : assets.animation`IdleLeft`,
                    (TargetDirection == 1) ? "IdleRight" : "IdleLeft",
                    100
                )
            } else SetDonutAnimation(
                assets.animation`Dead`,
                "Dead",
                200
            )

            DonutImg.x = Donut.x
            DonutImg.y = Donut.y

            for (let i = 0; i < LifeCounter.length; i++) {
                LifeCounter[i].setFlag(SpriteFlag.RelativeToCamera, true)
                LifeCounter[i].y = 15
                LifeCounter[i].x = 10 * i + 15
                LifeCounter[i].setImage(assets.image`LifeEmpty`)

                for (let j = 0; j < Lives; j++) {
                    LifeCounter[j].setImage(assets.image`Life`)
                }
            }

            if (Lives <= 0 && !Dead) {
                Donut.setFlag(SpriteFlag.Ghost, true)
                MovementLocked = true
                Dead = true
                StopMusic()
                timer.after(2000, () => ResetStage())
            }

            for (let Spawn of SpriteSpawnArray) {
                if (Spawn.Killed) continue
                let ExtraBuffer = Spawn.Spawner.ExtraBuffer || 0

                if (!Spawn.Spawned) {
                    if (!Spawn.CanSpawn) {
                        if (!InCameraBounds(Spawn.Tile.x, Spawn.Tile.y, SpawnBuffer + ExtraBuffer)) Spawn.CanSpawn = true
                    }
                    else if (InCameraBounds(Spawn.Tile.x, Spawn.Tile.y, SpawnBuffer + ExtraBuffer)) {
                        Spawn.Sprites = Spawn.Spawner.SpawnInstruction(Spawn.Tile, Spawn)
                        Spawn.Spawned = true
                        Spawn.CanSpawn = false
                    }
                } else {
                    let SpritesLeft = false
                    let OutsideCamera = true

                    for (let Sprite of Spawn.Sprites) {
                        if (Sprite && !(Sprite.flags & sprites.Flag.Destroyed)) {
                            SpritesLeft = true
                            if (InCameraBounds(Sprite.x, Sprite.y, SpawnBuffer + ExtraBuffer)) {
                                OutsideCamera = false
                            }
                        }
                    }

                    if (!SpritesLeft) {
                        if (!InCameraBounds(Spawn.Tile.x, Spawn.Tile.y, SpawnBuffer + ExtraBuffer)) {
                            Spawn.Spawned = false
                            Spawn.Sprites = []
                        }
                    } else if (OutsideCamera && !InCameraBounds(Spawn.Tile.x, Spawn.Tile.y, SpawnBuffer * 2 + ExtraBuffer)) {
                        if (Spawn.Spawner.DespawnInstruction) Spawn.Spawner.DespawnInstruction(Spawn.Sprites)
                        for (let Sprite of Spawn.Sprites) sprites.destroy(Sprite)
                        Spawn.Spawned = false
                        Spawn.Sprites = []
                    }
                }
            }

            if (Donut.x > (255 * 16) - 16) {
                CurrentPart += 1
                UpdateStage(CurrentStage, CurrentPart, true)
            }

            for (let EngineUpdate of EngineUpdateArray) EngineUpdate(DeltaTime)
        })

        scene.onHitWall(SpriteKind.Player, function (Donut, Wall) {
            if (tiles.getTileImage(Wall) == EngineTiles.Spike) SpikeCollision(Donut, Wall)
        })

        scene.onOverlapTile(SpriteKind.Player, EngineTiles.Button, function (Donut, Button) {
            if (Donut.bottom < Button.y && Donut.vy > 0) {
                StopMusic()
                music.stopAllSounds()
                InputLocked = true
                MoveInput = 0
                tiles.setTileAt(Button, EngineTiles.ButtonPressed)
                Donut.vy = -JumpForce * 0.9
                FullJump = true
                JumpBuffer = 0
                CurrentJumpState = JumpState.Rising
                ScreenShake(200, 6)
                timer.background(function () {
                    pauseUntil(() => Grounded)
                    StageComplete = true
                    StageClear(CurrentStage)
                    timer.after(1000, function () {
                        color.startFadeFromCurrent(color.Black, 500)
                        color.pauseUntilFadeDone()
                        CurrentStage += 1
                        CurrentPart = 1
                        UpdateStage(CurrentStage, CurrentPart)
                    })
                })
            }
        })
    }

    export function UpdateStage(Stage: number, Part: number, KeepY: boolean = false) {
        color.startFade(color.Black, color.originalPalette, 200)
        let PreviousY = Donut.y
        let PreviousVx = Donut.vx
        let PreviousVy = Donut.vy
        let PreviousCameraY = CameraY + CameraOffsetY

        sprites.destroyAllSpritesOfKind(SpriteKind.Platform)

        for (let CleanupHandler of CleanupHandlerArray) CleanupHandler()

        StageComplete = false
        CameraButtonLock = false
        Donut.setStayInScreen(false)
        InputLocked = true

        SpriteSpawnArray = []
        
        VisualTileMapLayers.deleteVisualTileMapLayers(0)
        VisualTileMapLayers.deleteVisualTileMapLayers(-2)

        for (let StageHandler of StageHandlerArray) {
            if (StageHandler(Stage, Part)) break
        }
        PlayMusic(Stage, Part)

        for (let Tile of tiles.getTilesByType(EngineTiles.Spawn)) {
            tiles.setTileAt(Tile, EngineTiles.Transparency)
            Donut.x = Tile.x
            Donut.y = KeepY ? PreviousY : Tile.y
            CameraX = Tile.x
            CameraY = KeepY ? PreviousCameraY : Tile.y
            Donut.vx = PreviousVx
            Donut.vy = PreviousVy
        }

        SemiSolids = tiles.getTilesByType(EngineTiles.SemiSolid)

        SpawnSprites()
    }

    export function ResetStage() {
        Lives = 3
        Dead = false
        Invincible = false
        MovementLocked = false
        InputLocked = false
        MoveInput = 0

        Donut.setFlag(SpriteFlag.Ghost, false)
        DonutImg.setFlag(SpriteFlag.Invisible, false)
        Donut.vx = 0
        Donut.vy = 0
        Donut.ay = BaseGravity * GravityNormal
        CurrentJumpState = JumpState.Grounded
        CurrentAnimation = ""

        if (!SaveCurrentPart) CurrentPart = 1
        UpdateStage(CurrentStage, CurrentPart)
    }

    export function LevelStartCard(Card: Image) {
        let StartCard = sprites.create(Card)
        StartCard.z = 100
        StartCard.x = userconfig.ARCADE_SCREEN_WIDTH / 2
        StartCard.y = userconfig.ARCADE_SCREEN_HEIGHT / 2 - 30
        StartCard.setFlag(SpriteFlag.RelativeToCamera, true)
        timer.after(2000, function() {
            StartCard.vx = -1000
            InputLocked = false
            MovementLocked = false
            timer.after(1000, () => sprites.destroy(StartCard))
        })
    }

    export function SpawnSprites() {
        for (let SpawnTile of SpawnTileArray) {
            for (let Tile of tiles.getTilesByType(SpawnTile.Tile)) {
                tiles.setTileAt(Tile, SpawnTile.ReplacementTile || EngineTiles.Transparency)
                let Spawn: SpriteSpawn = {
                    Spawner: SpawnTile,
                    Tile: Tile,
                    Spawned: false,
                    Killed: false,
                    Sprites: [],
                    CanSpawn: true,
                    ReverseTiles: []
                }
                if (tiles.getTileAt(Tile.col, Tile.row - 1) == EngineTiles.Reverse) {
                    Spawn.ReverseTiles.push("Up")
                    tiles.setTileAt(tiles.getTileLocation(Tile.col, Tile.row - 1), EngineTiles.Transparency)
                }
                if (tiles.getTileAt(Tile.col, Tile.row + 1) == EngineTiles.Reverse) {
                    Spawn.ReverseTiles.push("Down")
                    tiles.setTileAt(tiles.getTileLocation(Tile.col, Tile.row + 1), EngineTiles.Transparency)
                }
                if (tiles.getTileAt(Tile.col + 1, Tile.row) == EngineTiles.Reverse) {
                    Spawn.ReverseTiles.push("Right")
                    tiles.setTileAt(tiles.getTileLocation(Tile.col + 1, Tile.row), EngineTiles.Transparency)
                }
                if (tiles.getTileAt(Tile.col - 1, Tile.row) == EngineTiles.Reverse) {
                    Spawn.ReverseTiles.push("Left")
                    tiles.setTileAt(tiles.getTileLocation(Tile.col - 1, Tile.row), EngineTiles.Transparency)
                }

                SpriteSpawnArray.push(Spawn)
            }
        }
    }

    export function SpikeCollision(Donut: Sprite, Spike: tiles.Location) {
        if (Donut.bottom <= Spike.top + 2 && Donut.vy >= 0) {
            Lives = 0
            ApplyKnockback(Donut, Direction, JumpForce * 1.15, MaxSpeed * 0.75)
        }
    }

    export function ApplyKnockback(Sprite: Sprite, Direction: number, Vy: number, Vx: number, PlayHurtSound: boolean = true) {
        timer.background(function() {
            Sprite.vy = -Vy
            Sprite.vx = -Direction * Vx
            ScreenShake(100, 4)
            if (Sprite == Donut) {
                MovementLocked = true
                JumpBuffer = 0
                CoyoteTimer = 0
                FullJump = false
                CurrentJumpState = JumpState.Rising
                Iframes(PlayHurtSound)
                pause(400)
                if (Lives > 0) MovementLocked = false
            }
        })
    }

    export let CurrentAnimation = ""

    export function SetDonutAnimation(Animation: Image[], Name: string, Interval: number, Loop: boolean = true) {
        if (CurrentAnimation != Name) {
            CurrentAnimation = Name
            animation.runImageAnimation(DonutImg, Animation, Interval, Loop)
        }
    }

    export let SemiSolids: tiles.Location[] = []

    export function SemisolidCheck(Sprite: Sprite): boolean {
        if (Sprite.vy < 0) return false

        for (let Tile of SemiSolids) {
            if (Math.abs(Sprite.x - Tile.x) > 24) continue
            if (Sprite.right > Tile.left + 1 && Sprite.left < Tile.right - 1 && Sprite.bottom >= Tile.top && Sprite.bottom <= Tile.top + 8) {
                Sprite.bottom = Tile.top
                Sprite.vy = 0
                return true
            }
        }
        return false
    }

    export function Iframes(PlayHurtSound: boolean = true) {
        if (Lives <= 0) {
            if (PlayHurtSound) PlaySound("Dead")
            return
        }
        if (PlayHurtSound) PlaySound("Hurt")
        timer.background(function() {
            Invincible = true
            for (let i = 0; i < 2; i++) {
                pause(200)
                DonutImg.setFlag(SpriteFlag.Invisible, true)
                pause(200)
                DonutImg.setFlag(SpriteFlag.Invisible, false)
            }
            pause(200)
            for (let i = 0; i < 5; i++) {
                DonutImg.setFlag(SpriteFlag.Invisible, true)
                pause(100)
                DonutImg.setFlag(SpriteFlag.Invisible, false)
                pause(100)
            }
            Invincible = false
        })
    }

    export function ScreenShake(Duration: number, Intensity: number) {
        CameraShakeDuration = Duration / 1000
        CameraShakeIntensity = Intensity
    }

    export function InCameraBounds(x: number, y: number, buffer: number): boolean {
        let Width = (userconfig.ARCADE_SCREEN_WIDTH / 2) + buffer
        let Height = (userconfig.ARCADE_SCREEN_HEIGHT / 2) + buffer
        return Math.abs(x - scene.cameraProperty(CameraProperty.X)) <= Width && Math.abs(y - scene.cameraProperty(CameraProperty.Y)) <= Height
    }

    export function PlaySound(Sound: string) {
        if (Sound == "Jump") {
            for (let i = 0; i < 5; i++) music.play(music.createSoundEffect(WaveShape.Sawtooth, 1, 1461, 255, 0, 500, SoundExpressionEffect.None, InterpolationCurve.Linear), music.PlaybackMode.InBackground)
        } else if (Sound == "Stomp") {
            for (let i = 0; i < 5; i++) music.play(music.createSoundEffect(WaveShape.Square, 321, 1, 255, 0, 100, SoundExpressionEffect.None, InterpolationCurve.Linear), music.PlaybackMode.InBackground)
        } else if (Sound == "Hurt") {
            for (let i = 0; i < 5; i++) {
                music.play(music.createSoundEffect(WaveShape.Triangle, 681, 1, 255, 0, 200, SoundExpressionEffect.None, InterpolationCurve.Linear), music.PlaybackMode.InBackground)
                music.play(music.createSoundEffect(WaveShape.Noise, 1641, 1, 255, 0, 100, SoundExpressionEffect.None, InterpolationCurve.Linear), music.PlaybackMode.InBackground)
            }
        } else if (Sound == "Dead") {
            for (let i = 0; i < 2; i++) {
                music.play(music.createSoundEffect(WaveShape.Triangle, 681, 1, 255, 0, 1000, SoundExpressionEffect.Vibrato, InterpolationCurve.Linear), music.PlaybackMode.InBackground)
                music.play(music.createSoundEffect(WaveShape.Noise, 1641, 1, 255, 0, 1000, SoundExpressionEffect.Warble, InterpolationCurve.Linear), music.PlaybackMode.InBackground)
            }
        } else if (Sound == "Land") {
            for (let i = 0; i < 1; i++) {
                music.play(music.createSoundEffect(WaveShape.Noise, 1721, 1, 255, 0, 100, SoundExpressionEffect.None, InterpolationCurve.Linear), music.PlaybackMode.InBackground)
                music.play(music.createSoundEffect(WaveShape.Noise, 921, 1, 255, 0, 100, SoundExpressionEffect.None, InterpolationCurve.Linear), music.PlaybackMode.InBackground)
            }
        }
        PlayCustomSounds(Sound)
    }

    export function JumpPress() {
        if (MovementLocked || InputLocked) return
        JumpBuffer = BufferTime
        FullJump = true
    }

    export function JumpRelease() {
        if (MovementLocked || InputLocked) return
        FullJump = false
        if (Donut.vy < 0) Donut.vy *= 0.5
    }

    export function CheckJumpState() {
        if (Grounded) CoyoteTimer = CoyoteTime
        else CoyoteTimer -= DeltaTime

        if (JumpBuffer > 0) JumpBuffer -= DeltaTime

        switch (CurrentJumpState) {
            case JumpState.Grounded:
                if (!Grounded) {
                    CurrentJumpState = JumpState.Falling
                }

                if (JumpBuffer > 0) {
                    CurrentJumpState = JumpState.PreJump
                }
                break
            case JumpState.PreJump:
                PlaySound("Jump")
                FullJump = controller.A.isPressed()
                JumpBuffer = 0
                CoyoteTimer = 0
                RidingPlatform = null
                Donut.vy = FullJump ? -JumpForce : -JumpForce * 0.5
                CurrentJumpState = JumpState.Rising
                break
            case JumpState.Rising:
                Donut.ay = BaseGravity * GravityNormal
                if (Donut.isHittingTile(CollisionDirection.Top)) {
                    CurrentJumpState = JumpState.Falling
                }

                ApexTimer = ApexTime

                if (Donut.vy > -30) CurrentJumpState = JumpState.AtApex
                break
            case JumpState.AtApex:
                if (FullJump) {
                    Donut.ay = BaseGravity * GravityApex
                    if (ApexTimer > 0) ApexTimer -= DeltaTime
                    else CurrentJumpState = JumpState.Falling
                }
                else CurrentJumpState = JumpState.Falling
                break
            case JumpState.Falling:
                Donut.ay = BaseGravity * GravityFall
                if (JumpBuffer > 0 && CoyoteTimer > 0) CurrentJumpState = JumpState.PreJump
                else if (Grounded) CurrentJumpState = JumpState.Landed
                break
            case JumpState.Landed:
                CurrentJumpState = JumpState.Grounded
                PlaySound("Land")
                break
        }
    }

    export enum JumpState {
        Grounded,
        PreJump,
        Rising,
        AtApex,
        Falling,
        Landed
    }

    export interface SpawnTile {
        Tile: Image
        ReplacementTile?: Image
        ExtraBuffer?: number
        PermanentKill?: boolean
        SpawnInstruction: (Tile: tiles.Location, Spawn: SpriteSpawn) => Sprite[]
        DespawnInstruction?: (sprites: Sprite[]) => void
    }

    export interface SpriteSpawn {
        Spawner: SpawnTile
        Tile: tiles.Location
        Spawned: boolean
        Sprites: Sprite[]
        Killed: boolean
        CanSpawn: boolean
        ReverseTiles: string[]
    }

    export interface CoreTiles {
        Transparency: Image,
        Spawn: Image,
        Spike: Image,
        Button: Image,
        ButtonPressed: Image,
        SemiSolid: Image,
        Reverse: Image
    }
    
    export function CreateSpawnTile(SpawnTile: SpawnTile) {
        SpawnTileArray.push(SpawnTile)
    }

    export function SetKilled(Sprite: Sprite) {
        for (let SpriteSpawn of SpriteSpawnArray) {
            if (SpriteSpawn.Sprites.indexOf(Sprite) != -1) {
                if (SpriteSpawn.Spawner.PermanentKill) SpriteSpawn.Killed = true
                SpriteSpawn.Sprites = []
                break
            }
        }
    }

    export type StageHandler = (Stage: number, Part: number) => boolean

    export function CreateStage(StageHandler: StageHandler) {
        StageHandlerArray.push(StageHandler)
    }

    export type EngineUpdate = (DeltaTime: number) => void

    export function OnEngineUpdate(EngineUpdate: EngineUpdate) {
        EngineUpdateArray.push(EngineUpdate)
    }

    export type CleanupHandler = () => void

    export function OnStageCleanup(CleanupHandler: CleanupHandler) {
        CleanupHandlerArray.push(CleanupHandler)
    }

    export type MusicHandler = (Stage: number, Part: number) => void
    export type MusicStop = () => void

    export function OnMusicPlay(MusicHandler: MusicHandler) {
        MusicHandlerArray.push(MusicHandler)
    }

    export function OnMusicStop(MusicStop: MusicStop) {
        MusicStopArray.push(MusicStop)
    }

    function PlayMusic(Stage: number, Part: number) {
        for (let MusicHandler of MusicHandlerArray) MusicHandler(Stage, Part)
    }

    function StopMusic() {
        music.stopAllSounds()
        for (let MusicStop of MusicStopArray) MusicStop()
    }

    export type StageClearHandler = (Stage: number) => void

    export function OnStageClear(StageClearHandler: StageClearHandler) {
        StageClearHandlerArray.push(StageClearHandler)
    }

    function StageClear(Stage: number) {
        for (let StageClearHandler of StageClearHandlerArray) StageClearHandler(Stage)
    }

    export type SoundHandler = (Sound: string) => void

    export function CreateSound(SoundHandler: SoundHandler) {
        SoundHandlerArray.push(SoundHandler)
    }

    function PlayCustomSounds(Sound: string) {
        for (let SoundHandler of SoundHandlerArray) SoundHandler(Sound)
    }
}