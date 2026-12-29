// Native Liquid Glass surface (UIGlassEffect, iOS 26+), exposed to JS as "LiquidGlassView".
// Used as a background layer behind RN content; see src/components/glass/GlassSurface.js.
#import <React/RCTViewManager.h>
#import <UIKit/UIKit.h>

@interface LiquidGlassView : UIView
@property (nonatomic, assign) CGFloat glassRadius;
@property (nonatomic, assign) BOOL interactive;
@property (nonatomic, assign) BOOL clearGlass;
@property (nonatomic, strong, nullable) UIColor *glassTint;
// Optional left-to-right gradient drawn inside the glass.
@property (nonatomic, copy, nullable) NSArray *gradientColors;
@end

@implementation LiquidGlassView {
  UIVisualEffectView *_effectView;
  CAGradientLayer *_gradient;
  CAGradientLayer *_sheen; // top highlight and bright rim, drawn over the gradient
}

- (instancetype)initWithFrame:(CGRect)frame
{
  if (self = [super initWithFrame:frame]) {
    _effectView = [[UIVisualEffectView alloc] initWithEffect:nil];
    // The app is dark-only, so keep the glass dark in light mode too.
    _effectView.overrideUserInterfaceStyle = UIUserInterfaceStyleDark;
    [self addSubview:_effectView];
  }
  return self;
}

- (void)didSetProps:(NSArray<NSString *> *)changedProps
{
#if __IPHONE_OS_VERSION_MAX_ALLOWED >= 260000
  if (@available(iOS 26.0, *)) {
    UIGlassEffect *effect =
        [UIGlassEffect effectWithStyle:_clearGlass ? UIGlassEffectStyleClear : UIGlassEffectStyleRegular];
    effect.interactive = _interactive;
    effect.tintColor = _glassTint;
    _effectView.effect = effect;
    _effectView.cornerConfiguration =
        [UICornerConfiguration configurationWithUniformRadius:[UICornerRadius fixedRadius:_glassRadius]];
  }
#endif

  if (_gradientColors.count > 1) {
    if (!_gradient) {
      _gradient = [CAGradientLayer layer];
      _gradient.startPoint = CGPointMake(0, 0.5);
      _gradient.endPoint = CGPointMake(1, 0.5);
      _gradient.cornerCurve = kCACornerCurveContinuous;
      [_effectView.contentView.layer insertSublayer:_gradient atIndex:0];

      _sheen = [CAGradientLayer layer];
      _sheen.cornerCurve = kCACornerCurveContinuous;
      _sheen.colors = @[
        (id)[UIColor colorWithWhite:1 alpha:0.26].CGColor,
        (id)[UIColor colorWithWhite:1 alpha:0].CGColor,
        (id)[UIColor colorWithWhite:1 alpha:0.06].CGColor,
      ];
      _sheen.locations = @[ @0, @0.55, @1 ];
      _sheen.borderWidth = 1;
      _sheen.borderColor = [UIColor colorWithWhite:1 alpha:0.3].CGColor;
      [_effectView.contentView.layer insertSublayer:_sheen above:_gradient];
    }
    NSMutableArray *colors = [NSMutableArray new];
    for (UIColor *color in _gradientColors) {
      [colors addObject:(id)color.CGColor];
    }
    _gradient.colors = colors;
    _gradient.cornerRadius = _glassRadius;
    _sheen.cornerRadius = _glassRadius;
  } else {
    [_gradient removeFromSuperlayer];
    _gradient = nil;
    [_sheen removeFromSuperlayer];
    _sheen = nil;
  }
  [self setNeedsLayout];
}

- (void)layoutSubviews
{
  [super layoutSubviews];
  _effectView.frame = self.bounds;
  [CATransaction begin];
  [CATransaction setDisableActions:YES];
  _gradient.frame = self.bounds;
  _sheen.frame = self.bounds;
  [CATransaction commit];
}

@end

@interface LiquidGlassViewManager : RCTViewManager
@end

@implementation LiquidGlassViewManager

RCT_EXPORT_MODULE(LiquidGlassView)

- (UIView *)view
{
  return [LiquidGlassView new];
}

RCT_EXPORT_VIEW_PROPERTY(glassRadius, CGFloat)
RCT_EXPORT_VIEW_PROPERTY(interactive, BOOL)
RCT_EXPORT_VIEW_PROPERTY(clearGlass, BOOL)
RCT_EXPORT_VIEW_PROPERTY(glassTint, UIColor)
RCT_EXPORT_VIEW_PROPERTY(gradientColors, UIColorArray)

@end
