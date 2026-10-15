import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }

    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
String a=str(d.get("a")),b=str(d.get("b"));int[] digits=new int[a.length()+b.length()];for(int i=a.length()-1;i>=0;i--)for(int j=b.length()-1;j>=0;j--){int at=i+j+1,value=digits[at]+(a.charAt(i)-'0')*(b.charAt(j)-'0');digits[at]=value%10;digits[at-1]+=value/10;}StringBuilder out=new StringBuilder();for(int x:digits)if(x!=0||out.length()>0)out.append(x);return out.length()==0?"0":out.toString();
    }
}
